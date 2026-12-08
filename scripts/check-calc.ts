// Checks src/app/domain/calc.ts against the FRD worked examples.
// Run: npm run check:calc
import { cartTotals, sellingPrice, couponDiscount, allocate } from '../src/app/domain/calc.ts';

const eq = (name: string, a: unknown, b: unknown) => {
  const ok = JSON.stringify(a) === JSON.stringify(b);
  console.log(ok ? 'PASS' : 'FAIL', name, ok ? '' : `got ${JSON.stringify(a)} want ${JSON.stringify(b)}`);
  if (!ok) process.exitCode = 1;
};
const P = (orig: number, t: 'none' | 'flat' | 'percentage', v: number) => ({ priceType: 'paid' as const, originalPrice: orig, discountType: t, discountValue: v });
const C = (t: 'flat' | 'percentage', v: number, cap?: number) => ({ id: 'x', code: 'X', description: '', discountType: t, discountValue: v, maxCap: cap, redeemed: 0, status: 'active' as const, courseIds: [], createdAt: '' });

// §4.3 table
eq('4.3 row1', [sellingPrice(P(5000, 'flat', 500)), couponDiscount(C('percentage', 20), 4500)], [4500, 900]);
eq('4.3 row2', [sellingPrice(P(5000, 'percentage', 20)), couponDiscount(C('flat', 500), 4000)], [4000, 500]);
eq('4.3 row3', couponDiscount(C('percentage', 10), 4000), 400);
eq('4.3 row4', 4500 - couponDiscount(C('flat', 300), 4500), 4200);

// §5.3 sample: A 2000, B 3000 eligible for SAVE20; C 1500 not eligible
const save20 = { ...C('percentage', 20), id: 'save20' };
const t = cartTotals(
  [{ courseId: 'A', originalPrice: 2000, courseDiscount: 0, sellingPrice: 2000 }, { courseId: 'B', originalPrice: 3000, courseDiscount: 0, sellingPrice: 3000 }, { courseId: 'C', originalPrice: 1500, courseDiscount: 0, sellingPrice: 1500 }],
  { A: 'save20', B: 'save20' }, [save20], 0,
);
eq('5.3 subtotal/discount/final', [t.subtotal, t.couponDiscount, t.taxable], [6500, 1000, 5500]);

// §9.1 sample: 5000, 20% course discount, 10% coupon, GST 18%
const c10 = { ...C('percentage', 10), id: 'c10' };
const g = cartTotals([{ courseId: 'A', originalPrice: 5000, courseDiscount: 1000, sellingPrice: 4000 }], { A: 'c10' }, [c10], 18, { sellerState: 'TN', buyerState: 'TN' });
eq('9.1 taxable/gst/total', [g.taxable, g.gst, g.cgst, g.sgst, g.total], [3600, 648, 324, 324, 4248]);
const gi = cartTotals([{ courseId: 'A', originalPrice: 5000, courseDiscount: 1000, sellingPrice: 4000 }], { A: 'c10' }, [c10], 18, { sellerState: 'TN', buyerState: 'KA' });
eq('9.1 inter-state IGST', [gi.igst, gi.cgst], [648, 0]);

// §10.4 table (coupon-level allocation, items without the bundle): 2400 + 1500, SAVE10
const s10 = { ...C('percentage', 10), id: 's10' };
const r = cartTotals([{ courseId: 'L', originalPrice: 3000, courseDiscount: 600, sellingPrice: 2400 }, { courseId: 'B', originalPrice: 2000, courseDiscount: 500, sellingPrice: 1500 }], { L: 's10', B: 's10' }, [s10], 18);
eq('10.4 shares', r.lines.map((l) => [l.couponShare, l.taxable, l.gst, l.total]), [[240, 2160, 388.8, 2548.8], [150, 1350, 243, 1593]]);

// Flat coupon capped at eligible subtotal; % coupon cap
eq('flat capped', couponDiscount(C('flat', 1000), 600), 600);
eq('pct max cap', couponDiscount(C('percentage', 50, 300), 2000), 300);
eq('allocation rounding', allocate(100, [1, 1, 1]), [33.33, 33.33, 33.34]);
