/**
 * Prototype state: mock data + localStorage. No backend — payment gateway,
 * server-side verification and invoice generation are simulated here.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { cartTotals, courseDiscount, couponStatus, round2, sellingPrice, todayISO, type PricedLine } from './calc';
import * as seed from './seed';
import type { BillingDetails, Cart, Coupon, Course, CoursePricing, GstSettings, Order, Role, TenantSettings } from './types';

interface State {
  role: Role;
  courses: Course[];
  pricing: CoursePricing[];
  coupons: Coupon[];
  orders: Order[];
  gst: GstSettings;
  tenant: TenantSettings;
  cart: Cart;
  enrolments: string[];
}

const KEY = 'axle-ecommerce-v1';
const initial = (): State => ({
  role: 'admin',
  courses: seed.COURSES,
  pricing: seed.PRICING,
  coupons: seed.COUPONS,
  orders: seed.ORDERS,
  gst: seed.GST,
  tenant: seed.TENANT,
  cart: { items: [], coupons: {} },
  enrolments: seed.LEARNER_ENROLMENTS,
});

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...initial(), ...JSON.parse(raw) };
  } catch { /* ignore corrupt storage */ }
  return initial();
}

const uid = (p: string) => `${p}${Math.random().toString(36).slice(2, 8)}`;
/** Local date-time without zone, e.g. 2026-12-08T10:42:00 (tenant time zone in production). */
const nowISO = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 19);
};

export type Result = { ok: true; message?: string } | { ok: false; message: string };

/** Problems found when revalidating the cart before payment (FRD §7 "Checkout"). */
export interface CartIssue {
  kind: 'price-changed' | 'unavailable' | 'coupon-removed' | 'already-enrolled';
  courseId: string;
  message: string;
}

function useStoreValue() {
  const [s, setS] = useState<State>(load);
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(s)); }, [s]);
  const update = useCallback((fn: (s: State) => State) => setS(fn), []);

  /* ── Lookups ─────────────────────────────────────────────────────────── */
  const course = useCallback((id: string) => s.courses.find((c) => c.id === id), [s.courses]);
  const pricingFor = useCallback((courseId: string) => s.pricing.find((p) => p.courseId === courseId), [s.pricing]);
  /** Active, storefront-eligible pricing only. */
  const activePricing = useCallback((courseId: string) => {
    const p = pricingFor(courseId);
    return p && p.status === 'active' ? p : undefined;
  }, [pricingFor]);

  const pricedLine = useCallback((courseId: string): PricedLine | undefined => {
    const p = activePricing(courseId);
    if (!p) return undefined;
    return { courseId, originalPrice: p.priceType === 'free' ? 0 : p.originalPrice, courseDiscount: courseDiscount(p), sellingPrice: sellingPrice(p) };
  }, [activePricing]);

  /** Active coupons mapped to a course — "only applicable coupons can be selected". */
  const couponsForCourse = useCallback((courseId: string) =>
    s.coupons.filter((c) => c.courseIds.includes(courseId) && couponStatus(c) === 'active'), [s.coupons]);

  const totals = useCallback((buyerState?: string) => {
    const lines = s.cart.items.map((i) => pricedLine(i.courseId)).filter((l): l is PricedLine => !!l);
    return cartTotals(lines, s.cart.coupons, s.coupons, s.gst.enabled ? s.gst.rate : 0, { sellerState: s.gst.state, buyerState });
  }, [s.cart, s.coupons, s.gst, pricedLine]);

  const cartIssues = useCallback((): CartIssue[] => {
    const issues: CartIssue[] = [];
    for (const item of s.cart.items) {
      const c = course(item.courseId);
      const title = c?.title ?? 'This course';
      const line = pricedLine(item.courseId);
      if (!line) { issues.push({ kind: 'unavailable', courseId: item.courseId, message: `${title} is currently unavailable. Remove it to continue.` }); continue; }
      if (s.enrolments.includes(item.courseId)) issues.push({ kind: 'already-enrolled', courseId: item.courseId, message: `You are already enrolled in ${title}. Remove it to continue.` });
      if (line.sellingPrice !== item.priceSeen) issues.push({ kind: 'price-changed', courseId: item.courseId, message: `The price of ${title} has changed. Review the updated amount.` });
      const cid = s.cart.coupons[item.courseId];
      if (cid) {
        const cp = s.coupons.find((x) => x.id === cid);
        if (!cp || couponStatus(cp) !== 'active' || !cp.courseIds.includes(item.courseId)) {
          issues.push({ kind: 'coupon-removed', courseId: item.courseId, message: `Coupon ${cp?.code ?? ''} is no longer available for ${title}. The discount was removed.` });
        }
      }
    }
    return issues;
  }, [s.cart, s.coupons, s.enrolments, course, pricedLine]);

  /* ── Admin: pricing (§4) ─────────────────────────────────────────────── */
  const savePricing = (p: Omit<CoursePricing, 'id' | 'updatedAt'> & { id?: string }) =>
    update((st) => {
      const rec: CoursePricing = { ...p, id: p.id ?? uid('p'), updatedAt: nowISO() } as CoursePricing;
      const exists = st.pricing.some((x) => x.id === rec.id);
      return { ...st, pricing: exists ? st.pricing.map((x) => (x.id === rec.id ? rec : x)) : [rec, ...st.pricing] };
    });
  const setPricingStatus = (id: string, status: CoursePricing['status']) =>
    update((st) => ({ ...st, pricing: st.pricing.map((x) => (x.id === id ? { ...x, status, updatedAt: nowISO() } : x)) }));
  /** FRD §4.1 Delete: allowed only if the course has never been purchased. */
  const coursePurchased = (courseId: string) => s.orders.some((o) => o.lines.some((l) => l.courseId === courseId));
  /** Removes the monetisation mapping only — never the LMS course or past orders. */
  const removePricing = (id: string): Result => {
    const p = s.pricing.find((x) => x.id === id);
    if (p && coursePurchased(p.courseId)) return { ok: false, message: 'This course has been purchased, so its pricing cannot be removed. Deactivate it instead.' };
    update((st) => ({ ...st, pricing: st.pricing.filter((x) => x.id !== id) }));
    return { ok: true };
  };
  /** FRD §4.1 Mapped Coupons: set which coupons are mapped to a course (kept in each coupon's courseIds). */
  const setCourseCoupons = (courseId: string, couponIds: string[]) =>
    update((st) => ({
      ...st,
      coupons: st.coupons.map((c) => {
        const want = couponIds.includes(c.id);
        const has = c.courseIds.includes(courseId);
        if (want === has) return c;
        return { ...c, courseIds: want ? [...c.courseIds, courseId] : c.courseIds.filter((x) => x !== courseId) };
      }),
    }));

  /* ── Admin: coupons (§5) ─────────────────────────────────────────────── */
  const saveCoupon = (c: Omit<Coupon, 'id' | 'createdAt' | 'redeemed'> & { id?: string }): Result => {
    const dup = s.coupons.some((x) => x.code.toUpperCase() === c.code.toUpperCase() && x.id !== c.id);
    if (dup) return { ok: false, message: 'This coupon code already exists.' };
    const prevRec = s.coupons.find((x) => x.id === c.id);
    if (prevRec && c.usageLimit !== undefined && c.usageLimit < prevRec.redeemed)
      return { ok: false, message: 'Usage limit cannot be lower than the number of coupons already redeemed.' };
    update((st) => {
      const prev = st.coupons.find((x) => x.id === c.id);
      const rec: Coupon = { ...c, id: c.id ?? uid('cp'), code: c.code.toUpperCase(), createdAt: prev?.createdAt ?? todayISO(), redeemed: prev?.redeemed ?? 0 };
      return { ...st, coupons: prev ? st.coupons.map((x) => (x.id === rec.id ? rec : x)) : [rec, ...st.coupons] };
    });
    return { ok: true };
  };
  /** FRD §5.2 Activate: reasons that block activation (empty = can activate). */
  const couponActivationIssues = (c: Coupon): string[] => {
    const out: string[] = [];
    const today = todayISO();
    if (c.courseIds.length === 0) out.push('Map the coupon to at least one course.');
    if (!(c.discountValue > 0) || (c.discountType === 'percentage' && c.discountValue > 100)) out.push('The discount value is not valid.');
    if (c.expiry && c.expiry < today) out.push('The validity period has ended. Change the expiry date first.');
    if (c.usageLimit !== undefined && c.redeemed >= c.usageLimit) out.push('The usage limit has been reached. Raise the limit first.');
    return out;
  };
  /** Other active coupons already mapped to any of this coupon's courses (FRD §5.2 Activate — flagged to PM). */
  const overlappingActiveCoupons = (c: Coupon) =>
    s.coupons.filter((x) => x.id !== c.id && couponStatus(x) === 'active' && x.courseIds.some((id) => c.courseIds.includes(id)));
  const setCouponStatus = (id: string, status: Coupon['status']) =>
    update((st) => ({ ...st, coupons: st.coupons.map((x) => (x.id === id ? { ...x, status } : x)) }));
  const couponUsedInOrder = (c: Coupon) => c.redeemed > 0 || s.orders.some((o) => o.coupons.some((x) => x.code === c.code));
  const deleteCoupon = (id: string): Result => {
    const c = s.coupons.find((x) => x.id === id);
    if (c && couponUsedInOrder(c)) return { ok: false, message: 'This coupon has been used in an order and cannot be deleted. Deactivate it instead.' };
    update((st) => ({ ...st, coupons: st.coupons.filter((x) => x.id !== id) }));
    return { ok: true };
  };

  /* ── Learner: cart (§7) ──────────────────────────────────────────────── */
  const addToCart = (courseId: string): Result => {
    if (s.cart.items.some((i) => i.courseId === courseId)) return { ok: false, message: 'This course is already in your cart.' };
    if (s.enrolments.includes(courseId)) return { ok: false, message: 'You are already enrolled in this course.' };
    const line = pricedLine(courseId);
    if (!line) return { ok: false, message: 'This course is currently unavailable.' };
    update((st) => ({ ...st, cart: { ...st.cart, items: [...st.cart.items, { courseId, priceSeen: line.sellingPrice }] } }));
    return { ok: true, message: 'Added to cart.' };
  };
  const removeFromCart = (courseId: string) =>
    update((st) => {
      const { [courseId]: _drop, ...rest } = st.cart.coupons;
      return { ...st, cart: { items: st.cart.items.filter((i) => i.courseId !== courseId), coupons: rest } };
    });
  /** Assign a coupon to the given cart courses (replacing whatever they had). */
  const applyCoupon = (couponId: string, courseIds: string[]) =>
    update((st) => {
      const next = { ...st.cart.coupons };
      courseIds.forEach((id) => { next[id] = couponId; });
      return { ...st, cart: { ...st.cart, coupons: next } };
    });
  const removeCoupon = (couponId: string) =>
    update((st) => ({ ...st, cart: { ...st.cart, coupons: Object.fromEntries(Object.entries(st.cart.coupons).filter(([, v]) => v !== couponId)) } }));
  /** Learner reconfirms after revalidation: accept new prices, drop invalid coupons/items. */
  const acceptCartChanges = () =>
    update((st) => {
      const issues = cartIssues();
      const dropCourses = new Set(issues.filter((i) => i.kind === 'unavailable' || i.kind === 'already-enrolled').map((i) => i.courseId));
      const dropCoupons = new Set(issues.filter((i) => i.kind === 'coupon-removed').map((i) => i.courseId));
      const items = st.cart.items.filter((i) => !dropCourses.has(i.courseId)).map((i) => ({ ...i, priceSeen: pricedLine(i.courseId)?.sellingPrice ?? i.priceSeen }));
      const coupons = Object.fromEntries(Object.entries(st.cart.coupons).filter(([k]) => !dropCourses.has(k) && !dropCoupons.has(k)));
      return { ...st, cart: { items, coupons } };
    });
  const enrolFree = (courseId: string) => update((st) => ({ ...st, enrolments: [...new Set([...st.enrolments, courseId])] }));

  /* ── Checkout, payment and orders (§8, §9) ───────────────────────────── */
  const createPendingOrder = (billing: BillingDetails, gateway: Order['gateway']): string => {
    const t = totals(billing.state);
    const id = `ORD-${String(260000 + s.orders.length + 1)}`;
    const codeOf = (cid?: string) => s.coupons.find((c) => c.id === cid)?.code;
    const order: Order = {
      id, createdAt: nowISO(), learnerName: billing.name, learnerEmail: billing.email, gateway,
      gatewayRef: `${gateway === 'PayU' ? 'PAYU' : 'CCA'}${Math.floor(1e7 + Math.random() * 9e7)}`,
      paymentStatus: 'pending', enrolment: 'not-started',
      lines: t.lines.map((l) => {
        const c = course(l.courseId)!;
        return { courseId: l.courseId, title: c.title, category: c.category, originalPrice: l.originalPrice, courseDiscount: l.courseDiscount, sellingPrice: l.sellingPrice, couponCode: codeOf(l.couponId), couponShare: l.couponShare, taxable: l.taxable, gst: l.gst, total: l.total };
      }),
      coupons: t.appliedCoupons.map((a) => ({ code: a.coupon.code, discount: a.discount })),
      originalTotal: t.originalTotal, courseSavings: t.courseSavings, subtotal: t.subtotal, couponDiscount: t.couponDiscount,
      taxable: t.taxable, gstRate: s.gst.enabled ? s.gst.rate : 0, cgst: t.cgst, sgst: t.sgst, igst: t.igst, total: t.total,
      billing,
      seller: { legalName: s.gst.legalName, gstin: s.gst.gstin, address: s.gst.address, state: s.gst.state, sac: s.gst.sac },
    };
    update((st) => ({ ...st, orders: [order, ...st.orders] }));
    return id;
  };

  /**
   * Gateway callback after server-side verification. Idempotent: a duplicate
   * confirmation never creates a second invoice, redemption or enrolment (§12).
   */
  const confirmPayment = (orderId: string, outcome: 'success' | 'failed' | 'cancelled'): Result => {
    const order = s.orders.find((o) => o.id === orderId);
    if (!order) return { ok: false, message: 'Order not found.' };
    if (order.paymentStatus === 'success') return { ok: true, message: 'Payment was already confirmed.' };
    if (outcome !== 'success') {
      update((st) => ({ ...st, orders: st.orders.map((o) => (o.id === orderId ? { ...o, paymentStatus: outcome } : o)) }));
      return { ok: false, message: 'Payment was unsuccessful. Please retry.' };
    }
    // Last-redemption guard: a coupon that ran out meanwhile cannot be redeemed again.
    for (const oc of order.coupons) {
      const c = s.coupons.find((x) => x.code === oc.code);
      if (c && c.usageLimit !== undefined && c.redeemed >= c.usageLimit) {
        update((st) => ({ ...st, orders: st.orders.map((o) => (o.id === orderId ? { ...o, paymentStatus: 'failed' } : o)) }));
        return { ok: false, message: `Coupon ${c.code} has reached its usage limit. Review your cart and try again.` };
      }
    }
    update((st) => {
      const seq = st.gst.nextInvoiceSeq;
      const invoiceNo = `${st.gst.invoicePrefix}${String(seq).padStart(4, '0')}`;
      const usedCodes = new Set(order.coupons.map((c) => c.code));
      const purchased = new Set(order.lines.map((l) => l.courseId));
      return {
        ...st,
        orders: st.orders.map((o) => (o.id === orderId ? { ...o, paymentStatus: 'success', enrolment: 'enrolled', invoiceNo, invoiceDate: todayISO() } : o)),
        coupons: st.coupons.map((c) => (usedCodes.has(c.code) ? { ...c, redeemed: c.redeemed + 1 } : c)),
        gst: { ...st.gst, nextInvoiceSeq: seq + 1 },
        enrolments: [...new Set([...st.enrolments, ...purchased])],
        cart: { items: st.cart.items.filter((i) => !purchased.has(i.courseId)), coupons: Object.fromEntries(Object.entries(st.cart.coupons).filter(([k]) => !purchased.has(k))) },
      };
    });
    return { ok: true, message: `Your order ${orderId} is confirmed. Your purchased courses are available.` };
  };

  const retryEnrolment = (orderId: string) =>
    update((st) => ({ ...st, orders: st.orders.map((o) => (o.id === orderId && o.paymentStatus === 'success' ? { ...o, enrolment: 'enrolled' } : o)) }));

  /* ── Settings ────────────────────────────────────────────────────────── */
  const saveGst = (gst: GstSettings) => update((st) => ({ ...st, gst }));
  const saveTenant = (tenant: TenantSettings) => update((st) => ({ ...st, tenant }));
  const setRole = (role: Role) => update((st) => ({ ...st, role }));
  const resetDemo = () => setS(initial());

  return {
    ...s,
    course, pricingFor, activePricing, pricedLine, couponsForCourse, totals, cartIssues, couponUsedInOrder,
    savePricing, setPricingStatus, removePricing, coursePurchased, setCourseCoupons,
    saveCoupon, setCouponStatus, deleteCoupon, couponActivationIssues, overlappingActiveCoupons,
    addToCart, removeFromCart, applyCoupon, removeCoupon, acceptCartChanges, enrolFree,
    createPendingOrder, confirmPayment, retryEnrolment,
    saveGst, saveTenant, setRole, resetDemo,
    cartCount: s.cart.items.length,
    round2,
  };
}

export type Store = ReturnType<typeof useStoreValue>;
const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const value = useStoreValue();
  const memo = useMemo(() => value, [value]);
  return <Ctx.Provider value={memo}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore must be used inside <StoreProvider>');
  return v;
}
