import { useMemo, useState } from 'react';
import { IndianRupee, Percent, Tag } from 'lucide-react';
import { Button, Checkbox, FormField, Modal, SelectInput, TextInput, Toggle, notify } from '../../components/saas';
import { Segmented } from '../../components/shared/Segmented';
import { couponStatus, couponValueLabel, courseDiscount, inr, sellingPrice, validatePricing } from '../../domain/calc';
import { CATEGORIES } from '../../domain/seed';
import { useStore } from '../../domain/store';
import type { CoursePricing, DiscountType } from '../../domain/types';

/** FRD §4.1 Create / Edit course pricing. `record === null` creates. */
export function PricingFormModal({ record, onClose }: { record: CoursePricing | null; onClose: () => void }) {
  const store = useStore();
  const editing = !!record;
  const initialCourse = record ? store.course(record.courseId) : undefined;

  const [category, setCategory] = useState(initialCourse?.category ?? '');
  const [courseId, setCourseId] = useState(record?.courseId ?? '');
  const [priceType, setPriceType] = useState<'paid' | 'free'>(record?.priceType ?? 'paid');
  const [price, setPrice] = useState(record && record.priceType === 'paid' ? String(record.originalPrice) : '');
  const [discountType, setDiscountType] = useState<DiscountType>(record?.discountType ?? 'none');
  const [discountValue, setDiscountValue] = useState(record && record.discountType !== 'none' ? String(record.discountValue) : '');
  const [active, setActive] = useState(record ? record.status === 'active' : true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  // FRD §4.1 Mapped Coupons: admin adds/removes active coupons mapped to this course.
  const [couponIds, setCouponIds] = useState<string[]>(
    () => (record ? store.coupons.filter((c) => c.courseIds.includes(record.courseId) && couponStatus(c) === 'active').map((c) => c.id) : []),
  );
  const activeCoupons = store.coupons.filter((c) => couponStatus(c) === 'active');

  // One active pricing record per course: hide courses that already have one.
  const courseOptions = useMemo(
    () => store.courses.filter((c) => (!category || c.category === category) && (c.id === record?.courseId || !store.pricingFor(c.id))),
    [store, category, record],
  );

  const draft = {
    priceType,
    originalPrice: priceType === 'free' ? 0 : Number(price),
    discountType: priceType === 'free' ? ('none' as const) : discountType,
    discountValue: priceType === 'free' || discountType === 'none' ? 0 : Number(discountValue),
  };
  const preview = !Number.isNaN(draft.originalPrice) && draft.originalPrice > 0;

  const save = () => {
    const e: Record<string, string> = { ...validatePricing(draft) };
    if (!category) e.category = 'Select a category.';
    if (!courseId) e.courseId = 'Select a course.';
    setErrors(e);
    if (Object.keys(e).length) return;
    store.savePricing({ id: record?.id, courseId, ...draft, status: active ? 'active' : 'inactive' });
    // Only active coupons are managed here; inactive/expired mappings are left as they are.
    const keep = store.coupons.filter((c) => c.courseIds.includes(courseId) && couponStatus(c) !== 'active').map((c) => c.id);
    store.setCourseCoupons(courseId, draft.priceType === 'free' ? keep : [...keep, ...couponIds]);
    notify.success(editing ? 'Pricing updated — applies to new purchases only' : 'Course pricing added');
    onClose();
  };

  return (
    <Modal
      open
      onOpenChange={(o) => !o && onClose()}
      size="lg"
      title={editing ? 'Edit Course Pricing' : 'Add Course Pricing'}
      description={editing ? 'Changes apply to new purchases only. Completed orders keep their price snapshot.' : 'Set how an E-Learning course is sold in the storefront.'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={save}>{editing ? 'Save Changes' : 'Add Pricing'}</Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Category" required error={errors.category}>
            {({ id, describedBy, invalid }) => (
              <SelectInput id={id} aria-describedby={describedBy} invalid={invalid} value={category} disabled={editing}
                onChange={(e) => { setCategory(e.target.value); setCourseId(''); }}
                options={[{ value: '', label: 'Select category' }, ...CATEGORIES.map((c) => ({ value: c, label: c }))]} />
            )}
          </FormField>
          <FormField label="Course" required error={errors.courseId} hint={editing ? 'The course cannot be changed once priced.' : 'Only courses without a pricing record are listed.'}>
            {({ id, describedBy, invalid }) => (
              <SelectInput id={id} aria-describedby={describedBy} invalid={invalid} value={courseId} disabled={editing || !category}
                onChange={(e) => setCourseId(e.target.value)}
                options={[{ value: '', label: category ? 'Select course' : 'Select a category first' }, ...courseOptions.map((c) => ({ value: c.id, label: c.title }))]} />
            )}
          </FormField>
        </div>

        <Segmented name="priceType" label="Price type" value={priceType} onChange={setPriceType}
          options={[{ value: 'paid', label: 'Paid', icon: <IndianRupee /> }, { value: 'free', label: 'Free', icon: <Tag /> }]} />

        {priceType === 'free' ? (
          <p className="m-0 rounded-lg bg-[#F9FAFB] px-3 py-2.5 text-[13px] text-[#4B5563]">Free courses sell at ₹0 — discounts and coupons don’t apply. Switching to Free unmaps active coupons.</p>
        ) : (
          <>
            <FormField label="Original price (INR)" required error={errors.originalPrice} hint="Greater than ₹0, up to two decimals.">
              {({ id, describedBy, invalid }) => (
                <TextInput id={id} aria-describedby={describedBy} invalid={invalid} inputMode="decimal" leftIcon={<IndianRupee />}
                  placeholder="e.g. 2999" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^\d.]/g, ''))} />
              )}
            </FormField>

            <Segmented name="discountType" label="Discount type" value={discountType} onChange={(v) => { setDiscountType(v); setDiscountValue(''); }}
              options={[{ value: 'none', label: 'No discount' }, { value: 'flat', label: 'Flat amount', icon: <IndianRupee /> }, { value: 'percentage', label: 'Percentage', icon: <Percent /> }]} />

            {discountType !== 'none' && (
              <FormField label={discountType === 'flat' ? 'Discount amount (INR)' : 'Discount percentage'} required error={errors.discountValue}
                hint={discountType === 'flat' ? 'Cannot exceed the original price.' : 'Greater than 0 and up to 100.'}>
                {({ id, describedBy, invalid }) => (
                  <TextInput id={id} aria-describedby={describedBy} invalid={invalid} inputMode="decimal"
                    leftIcon={discountType === 'flat' ? <IndianRupee /> : <Percent />}
                    value={discountValue} onChange={(e) => setDiscountValue(e.target.value.replace(/[^\d.]/g, ''))} />
                )}
              </FormField>
            )}
          </>
        )}

        <div className="rounded-xl border border-[#FBC795] bg-[#FEF3E9] px-4 py-3" aria-live="polite">
          <p className="m-0 mb-2 text-[11px] font-semibold uppercase tracking-wide text-[#9A3412]">Final selling price (read-only)</p>
          {priceType === 'free' ? (
            <p className="m-0 text-2xl font-bold text-[#111827]">Free</p>
          ) : preview ? (
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="text-2xl font-bold text-[#111827]">{inr(Math.max(0, sellingPrice(draft)))}</span>
              {courseDiscount(draft) > 0 && (
                <>
                  <span className="text-[13px] text-[#6B7280] line-through">{inr(draft.originalPrice)}</span>
                  <span className="text-[13px] font-semibold text-[#15803D]">You save {inr(courseDiscount(draft))}</span>
                </>
              )}
            </div>
          ) : (
            <p className="m-0 text-[13px] text-[#4B5563]">Enter a price to see the final amount.</p>
          )}
          <p className="m-0 mt-1.5 text-[12px] text-[#4B5563]">GST is added at checkout (exclusive). Coupons are applied on this price.</p>
        </div>

        <Toggle checked={active} onChange={setActive} label="Active — show in storefront" description="Only active records appear in the catalogue." />

        {priceType === 'paid' && (
          <fieldset className="m-0 min-w-0 border-0 p-0">
            <legend className="mb-1.5 flex w-full items-center justify-between p-0 text-[13px] font-semibold text-[#374151]">
              <span>Mapped coupons <span className="font-normal text-[#6B7280]">(optional)</span></span>
              <span className="font-medium text-[#6B7280]">{couponIds.length} selected</span>
            </legend>
            <p className="m-0 mb-2 text-[12px] text-[#6B7280]">Active coupons learners can apply to this course. Changes apply to future purchases only.</p>
            {activeCoupons.length === 0 ? (
              <p className="m-0 rounded-lg bg-[#F9FAFB] px-3 py-2.5 text-[13px] text-[#4B5563]">No active coupons. Create one in Coupons.</p>
            ) : (
              <ul className="m-0 max-h-44 list-none overflow-y-auto rounded-lg border border-[#D1D5DB] p-1">
                {activeCoupons.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-3 rounded-md px-2.5 py-2 hover:bg-[#F9FAFB]">
                    <Checkbox label={c.code} checked={couponIds.includes(c.id)}
                      onChange={(on) => setCouponIds((ids) => (on ? [...ids, c.id] : ids.filter((x) => x !== c.id)))} />
                    <span className="shrink-0 text-[12px] text-[#6B7280]">{couponValueLabel(c)}</span>
                  </li>
                ))}
              </ul>
            )}
          </fieldset>
        )}
      </div>
    </Modal>
  );
}
