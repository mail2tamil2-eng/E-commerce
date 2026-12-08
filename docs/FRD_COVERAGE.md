# FRD coverage — Axle Korp E-Commerce (FRD v1.0, 27-10-2026)

Status of each FRD section in this prototype. **On hold** items are waiting for PM confirmation.

| FRD section | Status | Where |
|---|---|---|
| §2 Tenant enablement and roles | Built | Settings (`/admin/settings`) |
| §4 Course pricing and discounts | Built | Course Pricing (`/admin/pricing`) |
| §4.1 Mapped Coupons field on pricing | **On hold** (marked "hold" in FRD) | Coupons are mapped from the coupon form instead |
| §5 Coupons, with the **revised** application rules | Built | Coupons (`/admin/coupons`), Cart |
| §6 Bundles | **On hold** | `/on-hold/bundles` |
| §7 Cart, coupons, summary, revalidation | Built (courses only, no bundle rows) | Cart (`/learn/cart`) |
| §7 Storefront / catalogue cards | Minimal logged-in list only | Browse Courses (`/learn/courses`) |
| §8 Checkout, payment, orders | Built (gateway simulated) | Checkout, Payment, My Orders, Orders |
| §9 GST settings and tax invoices | Built (credit notes on hold with refunds) | GST & Invoices (`/admin/gst`) |
| §10 Refunds | **On hold** | `/on-hold/refunds`, `/on-hold/my-refunds` |
| §11 Notifications | In-app toasts only | — |
| §12 Audit and exceptions | Partly: duplicate callback, pending reconciliation, enrolment retry, last coupon redemption | Order details |
| §13 Pre-login storefront and configuration | **On hold** | `/on-hold/homepage` |

## What changed from the earlier Figma Make screens

- **Course pricing**: added Category, Free/Paid, Active/Inactive status, list filters, view, activate/deactivate, remove and CSV export. The single coupon dropdown on pricing was removed (§4.1 Mapped Coupons is on hold).
- **Coupons**: added Mapped courses (one or many), Maximum discount cap for % coupons, Active/Inactive with Expired and Exhausted derived automatically, filters, view, and delete only if never used (otherwise deactivate). Plus CSV export.
- **Cart**: the revised §5.3 rules. Learners can apply several coupons per order, at most one per course. A coupon applies to all of its mapped courses in the cart, and replacing a coupon on a course asks for confirmation. Only applicable coupons are listed.

## Calculation rules used (verified by `npm run check:calc`)

- Course selling price = original − course discount (flat, or original × % ÷ 100).
- Per coupon: eligible subtotal = sum of selling prices of the cart courses it is applied to. % coupon = eligible subtotal × % ÷ 100, limited by the max cap. Flat coupon = flat amount, limited to the eligible subtotal.
- Coupon discount is spread across its courses in proportion to their selling prices, rounded to 2 decimals, with the rounding difference on the last course (needed for invoices and future refunds).
- Taxable value = subtotal − coupon discounts. GST is exclusive and calculated per course. Same state for buyer and seller → CGST + SGST, otherwise IGST.

## Questions for the PM / FRD inconsistencies

1. **§5.3 scenario table still says "Only one coupon can be applied per purchase"**, which contradicts revised rule 1 (multiple coupons). §4.1 also says "one coupon redeemable per order". The prototype follows the revised rules: replacing asks per course.
2. **Flat coupon on several courses**: is the flat amount taken off once per order (prototype), or once per course?
3. **Usage limit**: one redemption per order even when the coupon covers several courses (prototype), or one per course?
4. **§7.1 worked example**: SAVE10 is "mapped to all 2 cart items except bundle", but the eligible subtotal is shown as ₹9,900, which includes the bundle. Without the bundle it should be ₹3,900 → ₹390 off. §10.4 then allocates SAVE10 to the bundle too.
5. **§6 allocation formula**: Allocated Price = Course Share (a %) × Bundle Selling Price needs ÷ 100 (37.5 × 6,000 ≠ 2,250). Bundles are on hold anyway.
6. **Homepage hold scope**: is the logged-in course catalogue on hold too, or only the public pre-login homepage (§13)?
7. **GST rate / SAC**: the FRD says 18% is illustrative and must be confirmed with finance.

## Prototype limits

No backend: data lives in `localStorage` (Settings → Reset demo data). The payment gateway, server-side verification, invoice PDF (browser "Save as PDF") and email notifications are simulated.
