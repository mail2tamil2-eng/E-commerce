import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { Lock, ShieldCheck } from 'lucide-react';
import { Button, Checkbox, FormField, PageHeader, SelectInput, TextArea, TextInput } from '../../components/saas';
import { Segmented } from '../../components/shared/Segmented';
import { GSTIN_RE, inr } from '../../domain/calc';
import { DEMO_LEARNER, INDIAN_STATES } from '../../domain/seed';
import { useStore } from '../../domain/store';
import type { BillingDetails, Order } from '../../domain/types';
import { OrderSummary } from './OrderSummary';

export function CheckoutPage() {
  const store = useStore();
  const navigate = useNavigate();
  const [b, setB] = useState<BillingDetails>({ name: DEMO_LEARNER.name, email: DEMO_LEARNER.email, phone: '', address: '', state: '', gstin: '' });
  const [gateway, setGateway] = useState<Order['gateway']>('CC Avenue');
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Never reach checkout with an empty or stale cart.
  if (store.cart.items.length === 0) return <Navigate to="/learn/cart" replace />;
  if (store.cartIssues().length) return <Navigate to="/learn/cart" replace />;

  const t = store.totals(b.state || undefined);
  const set = (k: keyof BillingDetails) => (v: string) => setB((x) => ({ ...x, [k]: v }));

  const pay = () => {
    const e: Record<string, string> = {};
    if (!b.name.trim()) e.name = 'Enter your full name.';
    if (!/^\S+@\S+\.\S+$/.test(b.email)) e.email = 'Enter a valid email address.';
    if (!/^[6-9]\d{9}$/.test(b.phone)) e.phone = 'Enter a valid 10-digit mobile number.';
    if (!b.address.trim()) e.address = 'Enter your billing address.';
    if (!b.state) e.state = 'Select your billing state.';
    if (b.gstin && !GSTIN_RE.test(b.gstin)) e.gstin = 'Enter a valid 15-character GSTIN, or leave it blank.';
    if (!agree) e.agree = 'Accept the terms of sale to continue.';
    setErrors(e);
    if (Object.keys(e).length) return;
    // Revalidate once more right before handing over to the gateway (FRD §7 Checkout).
    if (store.cartIssues().length) { navigate('/learn/cart'); return; }
    const id = store.createPendingOrder({ ...b, gstin: b.gstin || undefined }, gateway);
    navigate(`/learn/payment/${id}`);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Checkout" onBack={() => navigate('/learn/cart')} breadcrumbs={[{ label: 'My Cart', onClick: () => navigate('/learn/cart') }, { label: 'Checkout' }]} />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_360px]">
        <div className="flex flex-col gap-6">
          <section aria-labelledby="buyer-h" className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <h2 id="buyer-h" className="m-0 mb-4 text-base font-bold text-[#111827]">Buyer & billing details</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Full name (as on invoice)" required error={errors.name}>
                {({ id, describedBy, invalid }) => <TextInput id={id} aria-describedby={describedBy} invalid={invalid} autoComplete="name" value={b.name} onChange={(e) => set('name')(e.target.value)} />}
              </FormField>
              <FormField label="Email" required error={errors.email} hint="Your invoice is sent here.">
                {({ id, describedBy, invalid }) => <TextInput id={id} type="email" aria-describedby={describedBy} invalid={invalid} autoComplete="email" value={b.email} onChange={(e) => set('email')(e.target.value)} />}
              </FormField>
              <FormField label="Mobile number" required error={errors.phone}>
                {({ id, describedBy, invalid }) => <TextInput id={id} inputMode="tel" aria-describedby={describedBy} invalid={invalid} autoComplete="tel-national" maxLength={10} value={b.phone} onChange={(e) => set('phone')(e.target.value.replace(/\D/g, ''))} />}
              </FormField>
              <FormField label="Billing state" required error={errors.state} hint="Decides CGST + SGST or IGST.">
                {({ id, describedBy, invalid }) => (
                  <SelectInput id={id} aria-describedby={describedBy} invalid={invalid} value={b.state} onChange={(e) => set('state')(e.target.value)}
                    options={[{ value: '', label: 'Select state' }, ...INDIAN_STATES.map((s) => ({ value: s, label: s }))]} />
                )}
              </FormField>
              <FormField label="Billing address" required error={errors.address} className="sm:col-span-2">
                {({ id, describedBy, invalid }) => <TextArea id={id} rows={2} aria-describedby={describedBy} invalid={invalid} autoComplete="street-address" value={b.address} onChange={(e) => set('address')(e.target.value)} />}
              </FormField>
              <FormField label="GSTIN" error={errors.gstin} hint="Optional — only if you need a business invoice.">
                {({ id, describedBy, invalid }) => <TextInput id={id} aria-describedby={describedBy} invalid={invalid} maxLength={15} className="font-mono uppercase" value={b.gstin} onChange={(e) => set('gstin')(e.target.value.toUpperCase())} />}
              </FormField>
            </div>
          </section>

          <section aria-labelledby="items-h" className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <h2 id="items-h" className="m-0 mb-3 text-base font-bold text-[#111827]">Items ({t.lines.length})</h2>
            <ul className="m-0 flex list-none flex-col divide-y divide-gray-100 p-0 text-[13px]">
              {t.lines.map((l) => {
                const coupon = store.coupons.find((c) => c.id === l.couponId);
                return (
                  <li key={l.courseId} className="flex items-start justify-between gap-4 py-2.5">
                    <div>
                      <p className="m-0 font-semibold text-[#111827]">{store.course(l.courseId)?.title}</p>
                      <p className="m-0 text-[12px] text-[#4B5563]">
                        {l.courseDiscount > 0 && <>Course discount −{inr(l.courseDiscount)}</>}
                        {coupon && <>{l.courseDiscount > 0 && ' · '}<span className="font-mono">{coupon.code}</span> −{inr(l.couponShare)}</>}
                      </p>
                    </div>
                    <span className="tabular-nums font-semibold text-[#111827]">{inr(l.taxable)}</span>
                  </li>
                );
              })}
            </ul>
          </section>

          <section aria-labelledby="pay-h" className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <h2 id="pay-h" className="m-0 mb-4 text-base font-bold text-[#111827]">Payment</h2>
            <Segmented name="gateway" label="Pay with" value={gateway} onChange={setGateway}
              options={[{ value: 'CC Avenue', label: 'CC Avenue' }, { value: 'PayU', label: 'PayU' }]} />
            <p className="m-0 mt-3 flex items-center gap-2 text-[12px] text-[#4B5563]"><ShieldCheck aria-hidden className="size-4 text-[#15803D]" />You’ll be redirected to the secure payment page. Your order is confirmed only after the gateway verifies the payment.</p>
            <div className="mt-4">
              <Checkbox checked={agree} onChange={setAgree} label="I agree to the Terms of Sale and Privacy Policy, and confirm my billing details are correct." />
              {errors.agree && <p role="alert" className="m-0 mt-1.5 text-[12px] font-medium text-[#B91C1C]">{errors.agree}</p>}
            </div>
          </section>
        </div>

        <div className="lg:sticky lg:top-0">
          <OrderSummary t={t} gstRate={store.gst.enabled ? store.gst.rate : 0} split={!!b.state}
            footer={<Button fullWidth size="lg" leftIcon={<Lock />} onClick={pay}>Pay {inr(t.total)}</Button>} />
        </div>
      </div>
    </div>
  );
}
