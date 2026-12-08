/**
 * Pricing, coupon and GST maths from the FRD (§4.3, §5.3 revised flow, §7.1, §9.1).
 * Pure functions — no React, no storage — so they can be checked in isolation.
 */
import type { Cart, Coupon, CoursePricing, DerivedCouponStatus } from './types';

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export const inr = (n: number) =>
  `₹${n.toLocaleString('en-IN', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;

/* ── §4.3 Course pricing ───────────────────────────────────────────────── */

export function courseDiscount(p: Pick<CoursePricing, 'priceType' | 'originalPrice' | 'discountType' | 'discountValue'>): number {
  if (p.priceType === 'free') return 0;
  if (p.discountType === 'flat') return round2(Math.min(p.discountValue, p.originalPrice));
  if (p.discountType === 'percentage') return round2((p.originalPrice * p.discountValue) / 100);
  return 0;
}

export function sellingPrice(p: Pick<CoursePricing, 'priceType' | 'originalPrice' | 'discountType' | 'discountValue'>): number {
  if (p.priceType === 'free') return 0;
  return round2(p.originalPrice - courseDiscount(p));
}

export function discountLabel(p: Pick<CoursePricing, 'priceType' | 'discountType' | 'discountValue'>): string {
  if (p.priceType === 'free' || p.discountType === 'none') return '—';
  return p.discountType === 'flat' ? `Flat ${inr(p.discountValue)}` : `${p.discountValue}%`;
}

/** Field-level validation for the pricing form. Messages are the FRD's wording. */
export function validatePricing(p: { priceType: 'free' | 'paid'; originalPrice: number; discountType: string; discountValue: number }) {
  const errors: Record<string, string> = {};
  if (p.priceType === 'paid') {
    if (!(p.originalPrice > 0) || !/^\d+(\.\d{1,2})?$/.test(String(p.originalPrice))) {
      errors.originalPrice = 'Enter a valid course price greater than zero.';
    }
    if (p.discountType === 'flat') {
      if (!(p.discountValue > 0)) errors.discountValue = 'Enter a discount greater than zero.';
      else if (p.discountValue > p.originalPrice) errors.discountValue = 'Discount cannot exceed the course price.';
    }
    if (p.discountType === 'percentage') {
      if (!(p.discountValue > 0) || p.discountValue > 100) errors.discountValue = 'Enter a percentage greater than 0 and up to 100.';
    }
  }
  return errors;
}

/* ── §5 Coupons ────────────────────────────────────────────────────────── */

export function todayISO(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Expired and Exhausted are derived automatically (FRD §5.1). */
export function couponStatus(c: Coupon, today = todayISO()): DerivedCouponStatus {
  if (c.status === 'inactive') return 'inactive';
  if (c.expiry && c.expiry < today) return 'expired';
  if (c.usageLimit !== undefined && c.redeemed >= c.usageLimit) return 'exhausted';
  return 'active';
}

export const COUPON_MESSAGES: Record<Exclude<DerivedCouponStatus, 'active'>, string> = {
  inactive: 'This coupon is not available.',
  expired: 'This coupon is not available.',
  exhausted: 'This coupon has reached its usage limit.',
};

export function couponValueLabel(c: Pick<Coupon, 'discountType' | 'discountValue' | 'maxCap'>) {
  if (c.discountType === 'flat') return `${inr(c.discountValue)} off`;
  return `${c.discountValue}% off${c.maxCap ? ` (max ${inr(c.maxCap)})` : ''}`;
}

/** Coupon discount on its eligible subtotal: % (capped) or flat up to the subtotal. */
export function couponDiscount(c: Pick<Coupon, 'discountType' | 'discountValue' | 'maxCap'>, eligibleSubtotal: number) {
  if (eligibleSubtotal <= 0) return 0;
  if (c.discountType === 'flat') return round2(Math.min(c.discountValue, eligibleSubtotal));
  const raw = round2((eligibleSubtotal * c.discountValue) / 100);
  return c.maxCap ? Math.min(raw, c.maxCap) : raw;
}

/**
 * Split an amount across items by weight; round to 2 decimals and put the
 * rounding difference on the last item (FRD §10.4 allocation rule).
 */
export function allocate(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (sum <= 0) return weights.map(() => 0);
  const out = weights.map((w) => round2((total * w) / sum));
  const diff = round2(total - out.reduce((a, b) => a + b, 0));
  out[out.length - 1] = round2(out[out.length - 1] + diff);
  return out;
}

/* ── §7 / §9 Cart totals with GST (exclusive) ──────────────────────────── */

export interface PricedLine {
  courseId: string;
  originalPrice: number;
  courseDiscount: number;
  sellingPrice: number;
}

export interface LineTotals extends PricedLine {
  couponId?: string;
  couponShare: number;
  taxable: number;
  gst: number;
  total: number;
}

export interface CartTotals {
  lines: LineTotals[];
  appliedCoupons: { coupon: Coupon; courseIds: string[]; eligibleSubtotal: number; discount: number }[];
  originalTotal: number;
  courseSavings: number;
  subtotal: number;
  couponDiscount: number;
  taxable: number;
  gst: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
}

/**
 * Original → course discount → cart subtotal → coupon discount (eligible
 * courses only, per coupon) → GST exclusive → final payable.
 * Intra-state supply splits GST into CGST + SGST, otherwise IGST.
 */
export function cartTotals(
  lines: PricedLine[],
  assignments: Cart['coupons'],
  coupons: Coupon[],
  gstRate: number,
  opts: { sellerState?: string; buyerState?: string } = {},
): CartTotals {
  const shares = new Map<string, number>();
  const applied: CartTotals['appliedCoupons'] = [];

  const byCoupon = new Map<string, PricedLine[]>();
  for (const l of lines) {
    const cid = assignments[l.courseId];
    if (!cid) continue;
    byCoupon.set(cid, [...(byCoupon.get(cid) ?? []), l]);
  }
  for (const [cid, group] of byCoupon) {
    const coupon = coupons.find((c) => c.id === cid);
    if (!coupon) continue;
    const eligibleSubtotal = round2(group.reduce((a, l) => a + l.sellingPrice, 0));
    const discount = couponDiscount(coupon, eligibleSubtotal);
    allocate(discount, group.map((l) => l.sellingPrice)).forEach((s, i) => shares.set(group[i].courseId, s));
    applied.push({ coupon, courseIds: group.map((l) => l.courseId), eligibleSubtotal, discount });
  }

  const out: LineTotals[] = lines.map((l) => {
    const couponShare = shares.get(l.courseId) ?? 0;
    const taxable = round2(l.sellingPrice - couponShare);
    const gst = round2((taxable * gstRate) / 100);
    return { ...l, couponId: shares.has(l.courseId) ? assignments[l.courseId] : undefined, couponShare, taxable, gst, total: round2(taxable + gst) };
  });

  const sum = (f: (l: LineTotals) => number) => round2(out.reduce((a, l) => a + f(l), 0));
  const gst = sum((l) => l.gst);
  const intra = !opts.buyerState || !opts.sellerState || opts.buyerState === opts.sellerState;
  const cgst = intra ? round2(gst / 2) : 0;
  return {
    lines: out,
    appliedCoupons: applied,
    originalTotal: sum((l) => l.originalPrice),
    courseSavings: sum((l) => l.courseDiscount),
    subtotal: sum((l) => l.sellingPrice),
    couponDiscount: sum((l) => l.couponShare),
    taxable: sum((l) => l.taxable),
    gst,
    cgst,
    sgst: intra ? round2(gst - cgst) : 0,
    igst: intra ? 0 : gst,
    total: sum((l) => l.total),
  };
}

/** GSTIN: 2-digit state code, PAN (5 letters, 4 digits, 1 letter), entity no., Z, check char. */
export const GSTIN_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

/** Coupon code: A–Z / 0–9, up to 20 characters (proposed in FRD §5.1). */
export const COUPON_CODE_RE = /^[A-Z0-9]{1,20}$/;
