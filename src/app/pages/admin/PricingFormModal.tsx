import { useMemo, useState } from 'react';
import { IndianRupee, Percent, Tag } from 'lucide-react';
import { Button, FormField, Modal, SelectInput, TextInput, Toggle, notify } from '../../components/saas';
import { HoldNote } from '../../components/shared/HoldNote';
import { Segmented } from '../../components/shared/Segmented';
import { courseDiscount, inr, sellingPrice, validatePricing } from '../../domain/calc';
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
          <p className="m-0 rounded-lg bg-[#F9FAFB] px-3 py-2.5 text-[13px] text-[#4B5563]">Free courses sell at ₹0 — discounts and coupons don’t apply.</p>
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

        <HoldNote>Mapping coupons from this screen is waiting for PM confirmation. Map courses from Coupons → Mapped courses for now.</HoldNote>
      </div>
    </Modal>
  );
}
