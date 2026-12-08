import { useState } from 'react';
import { useNavigate } from 'react-router';
import { AlertTriangle, ArrowRight, BadgePercent, Check, ShoppingCart, Trash2, X } from 'lucide-react';
import { Button, EmptyState, IconButton, Modal, PageHeader, TextInput, notify } from '../../components/saas';
import { CourseThumb } from '../../components/shared/CourseThumb';
import { COUPON_MESSAGES, couponDiscount, couponStatus, couponValueLabel, inr } from '../../domain/calc';
import { useStore } from '../../domain/store';
import type { Coupon } from '../../domain/types';
import { OrderSummary } from './OrderSummary';

interface PendingReplace {
  coupon: Coupon;
  free: string[]; // cart courses with no coupon yet
  conflicts: { courseId: string; current: Coupon }[];
}

export function CartPage() {
  const store = useStore();
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState('');
  const [pending, setPending] = useState<PendingReplace | null>(null);
  const [showIssues, setShowIssues] = useState(false);

  const t = store.totals();
  const cartIds = store.cart.items.map((i) => i.courseId);
  const lineById = new Map(t.lines.map((l) => [l.courseId, l]));
  const couponById = (id?: string) => store.coupons.find((c) => c.id === id);
  const title = (id: string) => store.course(id)?.title ?? id;

  // "Available Coupons": active coupons mapped to at least one course in the cart.
  const available = store.coupons
    .filter((c) => couponStatus(c) === 'active' && c.courseIds.some((id) => cartIds.includes(id) && lineById.has(id)))
    .map((c) => {
      const ids = c.courseIds.filter((id) => lineById.has(id));
      const estimate = couponDiscount(c, ids.reduce((a, id) => a + (lineById.get(id)?.sellingPrice ?? 0), 0));
      const appliedTo = ids.filter((id) => store.cart.coupons[id] === c.id);
      return { c, ids, estimate, appliedTo };
    })
    .sort((a, b) => b.estimate - a.estimate);

  /** Revised §5.3 rule 7: confirm before replacing a coupon already on a course. */
  const requestApply = (c: Coupon) => {
    const ids = c.courseIds.filter((id) => lineById.has(id));
    if (ids.length === 0) { setCodeError('This coupon doesn’t apply to the courses in your cart.'); return; }
    const conflicts = ids
      .filter((id) => store.cart.coupons[id] && store.cart.coupons[id] !== c.id)
      .map((id) => ({ courseId: id, current: couponById(store.cart.coupons[id])! }))
      .filter((x) => x.current);
    const free = ids.filter((id) => !store.cart.coupons[id]);
    if (conflicts.length) { setPending({ coupon: c, free, conflicts }); return; }
    if (free.length === 0) { notify.info(`${c.code} is already applied`); return; }
    store.applyCoupon(c.id, free);
    notify.success(`${c.code} applied to ${free.length} course${free.length > 1 ? 's' : ''}`);
    setCode(''); setCodeError('');
  };

  const applyCode = () => {
    const c = store.coupons.find((x) => x.code === code.trim().toUpperCase());
    if (!c) { setCodeError('This coupon is not available.'); return; }
    const s = couponStatus(c);
    if (s !== 'active') { setCodeError(COUPON_MESSAGES[s]); return; }
    requestApply(c);
  };

  const finishReplace = (replace: boolean) => {
    if (!pending) return;
    const ids = replace ? [...pending.free, ...pending.conflicts.map((x) => x.courseId)] : pending.free;
    if (ids.length) {
      store.applyCoupon(pending.coupon.id, ids);
      notify.success(`${pending.coupon.code} applied to ${ids.length} course${ids.length > 1 ? 's' : ''}`);
    }
    setPending(null); setCode(''); setCodeError('');
  };

  const proceed = () => {
    if (store.cartIssues().length) { setShowIssues(true); return; }
    navigate('/learn/checkout');
  };

  const issues = store.cartIssues();

  if (store.cart.items.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="My Cart" breadcrumbs={[{ label: 'Learning' }, { label: 'My Cart' }]} />
        <div className="rounded-2xl border border-gray-100 bg-white shadow-sm">
          <EmptyState icon={ShoppingCart} title="Your cart is empty" description="Add a course to continue." action={<Button onClick={() => navigate('/learn/courses')}>Browse courses</Button>} />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="My Cart"
        badge={<span className="rounded-full bg-[#F3F4F6] px-2.5 py-0.5 text-[13px] font-semibold text-[#374151]">{store.cart.items.length} item{store.cart.items.length > 1 ? 's' : ''} · {store.cart.items.length} course{store.cart.items.length > 1 ? 's' : ''}</span>}
        breadcrumbs={[{ label: 'Learning' }, { label: 'My Cart' }]}
      />

      {(showIssues || issues.some((i) => i.kind !== 'price-changed')) && issues.length > 0 && (
        <div role="alert" className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 px-5 py-4">
          <p className="m-0 flex items-center gap-2 text-[14px] font-bold text-amber-900"><AlertTriangle aria-hidden className="size-4" />Review your cart before checkout</p>
          <ul className="m-0 flex list-disc flex-col gap-1 pl-6 text-[13px] text-amber-900">{issues.map((i) => <li key={i.kind + i.courseId}>{i.message}</li>)}</ul>
          <div><Button size="sm" onClick={() => { store.acceptCartChanges(); setShowIssues(false); notify.success('Cart updated. Review the totals and continue.'); }}>Accept changes and update cart</Button></div>
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_360px]">
        <div className="flex flex-col gap-6">
          <section aria-labelledby="items-h" className="rounded-2xl border border-gray-100 bg-white shadow-sm">
            <h2 id="items-h" className="m-0 border-b border-gray-100 px-6 py-4 text-base font-bold text-[#111827]">Courses</h2>
            <ul className="m-0 list-none p-0">
              {store.cart.items.map((item) => {
                const c = store.course(item.courseId)!;
                const p = store.pricingFor(item.courseId);
                const l = lineById.get(item.courseId);
                const applied = couponById(store.cart.coupons[item.courseId]);
                return (
                  <li key={item.courseId} className="flex gap-4 border-b border-gray-100 px-6 py-4 last:border-0">
                    <CourseThumb title={c.title} hue={c.hue} className="size-16 text-lg" />
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="m-0 text-[12px] font-semibold uppercase tracking-wide text-[#6B7280]">{c.category}</p>
                          <p className="m-0 text-[14px] font-bold text-[#111827]">{c.title}</p>
                        </div>
                        <IconButton variant="table" tone="danger" label={`Remove ${c.title} from cart`} icon={<Trash2 />}
                          onClick={() => { store.removeFromCart(item.courseId); notify.info(`${c.title} removed. Totals recalculated.`); }} />
                      </div>
                      {l ? (
                        <div className="flex flex-wrap items-baseline gap-x-2.5">
                          <span className="text-[15px] font-bold text-[#111827]">{inr(l.sellingPrice)}</span>
                          {l.courseDiscount > 0 && <>
                            <span className="text-[13px] text-[#6B7280] line-through">{inr(l.originalPrice)}</span>
                            <span className="text-[12px] font-semibold text-[#15803D]">{p?.discountType === 'percentage' ? `${p.discountValue}% off` : `${inr(l.courseDiscount)} off`}</span>
                          </>}
                        </div>
                      ) : <p className="m-0 text-[13px] font-semibold text-[#B91C1C]">This course is currently unavailable.</p>}
                      {applied && l && (
                        <p className="m-0 inline-flex w-fit items-center gap-2 rounded-md bg-[#F0FDF4] px-2 py-1 text-[12px] text-[#15803D]">
                          <BadgePercent aria-hidden className="size-3.5" />
                          <span><span className="font-mono font-bold">{applied.code}</span> applied · −{inr(l.couponShare)}</span>
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <section aria-labelledby="coupons-h" className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <div className="mb-1 flex items-center justify-between gap-3">
              <h2 id="coupons-h" className="m-0 text-base font-bold text-[#111827]">Available coupons</h2>
              <span className="text-[12px] text-[#6B7280]">You can use different coupons on different courses</span>
            </div>
            <p className="m-0 mb-4 text-[13px] text-[#4B5563]">A coupon applies to all courses it is mapped to in your cart. Other courses are not affected.</p>

            <div className="mb-4 flex items-start gap-2">
              <div className="flex-1">
                <label htmlFor="coupon-code" className="sr-only">Coupon code</label>
                <TextInput id="coupon-code" placeholder="Have a code? Enter it here" className="font-mono uppercase" value={code} invalid={!!codeError}
                  aria-describedby={codeError ? 'coupon-err' : undefined}
                  onChange={(e) => { setCode(e.target.value.toUpperCase()); setCodeError(''); }}
                  onKeyDown={(e) => e.key === 'Enter' && code && applyCode()} />
                {codeError && <p id="coupon-err" role="alert" className="m-0 mt-1.5 text-[12px] font-medium text-[#B91C1C]">{codeError}</p>}
              </div>
              <Button variant="secondary" onClick={applyCode} disabled={!code.trim()}>Apply</Button>
            </div>

            {available.length === 0 ? (
              <p className="m-0 rounded-lg bg-[#F9FAFB] px-3 py-3 text-[13px] text-[#4B5563]">No coupons are available for the courses in your cart.</p>
            ) : (
              <ul className="m-0 flex list-none flex-col gap-3 p-0">
                {available.map(({ c, ids, estimate, appliedTo }) => {
                  const fully = appliedTo.length === ids.length;
                  return (
                    <li key={c.id} className={`flex flex-wrap items-center gap-4 rounded-xl border px-4 py-3 ${appliedTo.length ? 'border-[#86EFAC] bg-[#F0FDF4]' : 'border-dashed border-[#FBC795] bg-[#FFFBF6]'}`}>
                      <span className="rounded-md bg-white px-2.5 py-1 font-mono text-[13px] font-bold tracking-wide text-[#9A3412] ring-1 ring-[#FBC795]">{c.code}</span>
                      <div className="min-w-0 flex-1">
                        <p className="m-0 text-[13px] font-semibold text-[#111827]">{couponValueLabel(c)}{c.description && <span className="font-normal text-[#4B5563]"> · {c.description}</span>}</p>
                        <p className="m-0 text-[12px] text-[#4B5563]">Applies to: {ids.map(title).join(', ')}</p>
                        <p className="m-0 text-[12px] font-semibold text-[#15803D]">Save {inr(estimate)}{c.expiry && <span className="font-normal text-[#6B7280]"> · valid till {c.expiry.split('-').reverse().join('/')}</span>}</p>
                      </div>
                      {fully ? (
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#15803D]"><Check aria-hidden className="size-4" />Applied</span>
                          <Button variant="ghost" size="sm" leftIcon={<X />} onClick={() => { store.removeCoupon(c.id); notify.info(`${c.code} removed`); }}>Remove</Button>
                        </div>
                      ) : (
                        <Button variant="ai-outline" size="sm" onClick={() => requestApply(c)}>{appliedTo.length ? 'Apply to all' : 'Apply'}</Button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <div className="lg:sticky lg:top-0">
          <OrderSummary t={t} gstRate={store.gst.enabled ? store.gst.rate : 0}
            footer={<Button fullWidth size="lg" rightIcon={<ArrowRight />} onClick={proceed}>Proceed to checkout</Button>} />
        </div>
      </div>

      <Modal
        open={!!pending}
        onOpenChange={(o) => !o && setPending(null)}
        tone="warning"
        title="Replace the existing coupon?"
        description={pending ? `${pending.coupon.code} also applies to courses that already have a coupon.` : undefined}
        footer={
          <>
            <Button variant="secondary" onClick={() => setPending(null)}>Cancel</Button>
            {pending && pending.free.length > 0 && <Button variant="secondary" onClick={() => finishReplace(false)}>Keep current coupons</Button>}
            <Button onClick={() => finishReplace(true)}>Replace</Button>
          </>
        }
      >
        {pending && (
          <div className="flex flex-col gap-3 text-[13px]">
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {pending.conflicts.map(({ courseId, current }) => (
                <li key={courseId} className="rounded-lg bg-[#F9FAFB] px-3 py-2">
                  <span className="font-semibold text-[#111827]">{title(courseId)}</span>
                  <span className="block text-[#4B5563]"><span className="font-mono">{current.code}</span> → <span className="font-mono font-semibold text-[#9A3412]">{pending.coupon.code}</span></span>
                </li>
              ))}
            </ul>
            {pending.free.length > 0 && <p className="m-0 text-[#4B5563]">It will also be applied to: {pending.free.map(title).join(', ')}.</p>}
          </div>
        )}
      </Modal>
    </div>
  );
}
