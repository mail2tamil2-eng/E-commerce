import { useMemo, useState } from 'react';
import { IndianRupee, Percent, Search } from 'lucide-react';
import { Button, Checkbox, FormField, Modal, TextArea, TextInput, Toggle, notify } from '../../components/saas';
import { Segmented } from '../../components/shared/Segmented';
import { COUPON_CODE_RE, inr, sellingPrice, todayISO } from '../../domain/calc';
import { useStore } from '../../domain/store';
import type { Coupon, CouponType } from '../../domain/types';

/** FRD §5.1 Create / Edit coupon, plus revised §5.3: map to one or more courses. */
export function CouponFormModal({ record, onClose }: { record: Coupon | null; onClose: () => void }) {
  const store = useStore();
  const editing = !!record;
  const [code, setCode] = useState(record?.code ?? '');
  const [description, setDescription] = useState(record?.description ?? '');
  const [type, setType] = useState<CouponType>(record?.discountType ?? 'percentage');
  const [value, setValue] = useState(record ? String(record.discountValue) : '');
  const [cap, setCap] = useState(record?.maxCap ? String(record.maxCap) : '');
  const [expiry, setExpiry] = useState(record?.expiry ?? '');
  const [limit, setLimit] = useState(record?.usageLimit !== undefined ? String(record.usageLimit) : '');
  const [courseIds, setCourseIds] = useState<string[]>(record?.courseIds ?? []);
  const [active, setActive] = useState(record ? record.status === 'active' : true);
  const [courseQuery, setCourseQuery] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Only paid, priced courses can carry a coupon.
  const eligible = useMemo(
    () => store.pricing.filter((p) => p.priceType === 'paid').map((p) => ({ p, c: store.course(p.courseId)! })).filter(({ c }) => !!c),
    [store],
  );
  const shown = eligible.filter(({ c }) => c.title.toLowerCase().includes(courseQuery.trim().toLowerCase()));

  const save = () => {
    const e: Record<string, string> = {};
    const v = Number(value);
    if (!code) e.code = 'Enter a coupon code.';
    else if (!COUPON_CODE_RE.test(code)) e.code = 'Use letters A–Z and numbers 0–9 only, up to 20 characters.';
    else if (store.coupons.some((c) => c.code === code && c.id !== record?.id)) e.code = 'This coupon code already exists.';
    if (type === 'flat' && !(v > 0)) e.value = 'Enter an amount greater than ₹0.';
    if (type === 'percentage' && !(v > 0 && v <= 100)) e.value = 'Enter a percentage greater than 0 and up to 100.';
    if (type === 'percentage' && cap && !(Number(cap) > 0)) e.cap = 'Enter a positive amount, or leave blank for no cap.';
    if (limit && !/^[1-9]\d*$/.test(limit)) e.limit = 'Enter a positive whole number, or leave blank for unlimited.';
    else if (editing && limit && Number(limit) < record!.redeemed) e.limit = 'Usage limit cannot be lower than the number of coupons already redeemed.';
    if (!editing && expiry && expiry < todayISO()) e.expiry = 'Choose today or a future date.';
    if (courseIds.length === 0) e.courses = 'Map the coupon to at least one course.';
    setErrors(e);
    if (Object.keys(e).length) return;

    const res = store.saveCoupon({
      id: record?.id, code, description: description.trim(), discountType: type, discountValue: v,
      maxCap: type === 'percentage' && cap ? Number(cap) : undefined, expiry: expiry || undefined,
      usageLimit: limit ? Number(limit) : undefined, status: active ? 'active' : 'inactive', courseIds,
    });
    if (!res.ok) { setErrors(res.message.startsWith('Usage limit') ? { limit: res.message } : { code: res.message }); return; }
    notify.success(editing ? 'Coupon updated — applies to future redemptions' : `Coupon ${code} created`);
    onClose();
  };

  const toggleCourse = (id: string, on: boolean) => setCourseIds((ids) => (on ? [...ids, id] : ids.filter((x) => x !== id)));

  return (
    <Modal
      open
      onOpenChange={(o) => !o && onClose()}
      size="lg"
      title={editing ? 'Edit Coupon' : 'Create Coupon'}
      description={editing ? `Changes apply to future purchases only. Redeemed so far: ${record!.redeemed}.` : 'Coupons apply to the selling price of the courses they are mapped to.'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={save}>{editing ? 'Save Changes' : 'Create Coupon'}</Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Coupon code" required error={errors.code} hint={editing ? 'The coupon code cannot be changed after creation.' : 'Unique, not case-sensitive. A–Z and 0–9, up to 20 characters.'}>
            {({ id, describedBy, invalid }) => (
              <TextInput id={id} aria-describedby={describedBy} invalid={invalid} maxLength={20} placeholder="e.g. SAVE10"
                className="font-mono uppercase tracking-wide" value={code} disabled={editing} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s/g, ''))} />
            )}
          </FormField>
          <FormField label="Expiry date" error={errors.expiry} hint="Optional. Valid until the end of this day.">
            {({ id, describedBy, invalid }) => (
              <TextInput id={id} type="date" aria-describedby={describedBy} invalid={invalid} value={expiry} onChange={(e) => setExpiry(e.target.value)} />
            )}
          </FormField>
        </div>

        <FormField label="Description" hint="Optional. Shown to learners under Available Coupons.">
          {({ id, describedBy }) => <TextArea id={id} aria-describedby={describedBy} rows={2} maxLength={120} value={description} onChange={(e) => setDescription(e.target.value)} />}
        </FormField>

        <Segmented name="couponType" label="Discount type" value={type} onChange={(t) => { setType(t); setCap(''); }}
          options={[{ value: 'percentage', label: 'Percentage', icon: <Percent /> }, { value: 'flat', label: 'Flat amount', icon: <IndianRupee /> }]} />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <FormField label={type === 'flat' ? 'Discount amount (INR)' : 'Discount %'} required error={errors.value}>
            {({ id, describedBy, invalid }) => (
              <TextInput id={id} aria-describedby={describedBy} invalid={invalid} inputMode="decimal" leftIcon={type === 'flat' ? <IndianRupee /> : <Percent />}
                value={value} onChange={(e) => setValue(e.target.value.replace(/[^\d.]/g, ''))} />
            )}
          </FormField>
          {type === 'percentage' && (
            <FormField label="Maximum discount cap" error={errors.cap} hint="Optional ₹ limit.">
              {({ id, describedBy, invalid }) => (
                <TextInput id={id} aria-describedby={describedBy} invalid={invalid} inputMode="decimal" leftIcon={<IndianRupee />}
                  value={cap} onChange={(e) => setCap(e.target.value.replace(/[^\d.]/g, ''))} />
              )}
            </FormField>
          )}
          <FormField label="Usage limit" error={errors.limit} hint={editing ? `Blank = unlimited. At least ${record!.redeemed} (already redeemed).` : 'Blank = unlimited.'}>
            {({ id, describedBy, invalid }) => (
              <TextInput id={id} aria-describedby={describedBy} invalid={invalid} inputMode="numeric" value={limit} onChange={(e) => setLimit(e.target.value.replace(/\D/g, ''))} />
            )}
          </FormField>
        </div>

        <fieldset className="m-0 min-w-0 border-0 p-0">
          <legend className="mb-1.5 flex w-full items-center justify-between p-0 text-[13px] font-semibold text-[#374151]">
            <span>Mapped courses <span className="text-[#DC2626]" aria-hidden>*</span><span className="sr-only"> (required)</span></span>
            <span className="font-medium text-[#6B7280]">{courseIds.length} selected</span>
          </legend>
          <p className="m-0 mb-2 text-[12px] text-[#6B7280]">The coupon applies to every selected course in a learner’s cart. Other courses are not affected.</p>
          <div className={`rounded-lg border ${errors.courses ? 'border-[#DC2626]' : 'border-[#D1D5DB]'}`}>
            <div className="border-b border-[#E5E7EB] p-2">
              <TextInput aria-label="Search courses" placeholder="Search courses…" leftIcon={<Search />} value={courseQuery} onChange={(e) => setCourseQuery(e.target.value)} className="border-transparent" />
            </div>
            <ul className="m-0 max-h-52 list-none overflow-y-auto p-1">
              {shown.length === 0 && <li className="px-3 py-3 text-[13px] text-[#6B7280]">No paid courses match.</li>}
              {shown.map(({ p, c }) => (
                <li key={c.id} className="flex items-center justify-between gap-3 rounded-md px-2.5 py-2 hover:bg-[#F9FAFB]">
                  <Checkbox label={c.title} checked={courseIds.includes(c.id)} onChange={(on) => toggleCourse(c.id, on)} />
                  <span className="shrink-0 text-[12px] text-[#6B7280]">
                    {inr(sellingPrice(p))}{p.status === 'inactive' && ' · inactive'}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          {errors.courses && <p role="alert" className="mt-1.5 text-[12px] font-medium text-[#B91C1C]">{errors.courses}</p>}
        </fieldset>

        <Toggle checked={active} onChange={setActive} label="Active" description="Expired and Exhausted are set automatically from the expiry date and usage limit." />
      </div>
    </Modal>
  );
}
