# Axle KORP — E-Commerce module (prototype)

Course pricing, coupons, cart, checkout with GST, orders and tax invoices for the Axle KORP LMS.
Built on the **AI Content Authoring design system** (from the `Content-creation` repo,
`src/app/components/saas/`) re-themed with **primary colour `#F48120`**.

Scope follows the updated *Axle Korp E-Commerce FRD 27-10-2026*. **Bundles, Refunds and the Pre-login Homepage are on
hold** pending PM confirmation. See [`docs/FRD_COVERAGE.md`](docs/FRD_COVERAGE.md) for coverage and open questions.

## Run

```bash
npm install
npm run dev          # http://localhost:5173
npm run build
npm run typecheck
npm run check:calc   # checks pricing / coupon / GST maths against the FRD examples
```

Use **View as: Tenant Admin / Learner** in the header to switch between the admin screens and the learner flow.

## Screens

| Admin | Learner |
|---|---|
| Course Pricing · Coupons · Orders (+ details, reconcile, retry enrolment) · GST & Invoices · Settings | Browse Courses · My Cart (multi-coupon) · Checkout · Payment (simulated) · My Orders (+ invoice) |

## Colour rules for `#F48120`

White text on `#F48120` is only 2.6:1 and fails WCAG AA. So:

- Primary buttons, active nav icon and the cart badge use **`#F48120` with dark text `#111827`** (6.6:1).
- Orange **text, links, focus rings and toggles** use **`#C2410C`** (5.2:1 on white).
- Soft orange backgrounds use `#FEF3E9`, with text `#9A3412`.

Tokens: `src/app/components/saas/tokens.ts`.

## Structure

```
src/app/
  domain/      types, seed data, calc.ts (FRD formulas), store.tsx (state + localStorage)
  components/
    saas/      design-system components (copied from Content-creation, re-themed)
    shared/    module helpers: Layout, FilterBar, StatusPill, InvoiceModal, Segmented…
  pages/
    admin/     CoursePricingPage, CouponManagementPage, AdminOrdersPage, GstInvoicesPage, EcommerceSettingsPage
    learner/   CataloguePage, CartPage, CheckoutPage, PaymentPage, MyOrdersPage
    OrderDetailsPage.tsx, OnHoldPage.tsx
```

No backend yet: payment gateway, verification, invoice PDF and notifications are simulated.
