export type DiscountType = 'none' | 'flat' | 'percentage';
export type CouponType = 'flat' | 'percentage';
export type RecordStatus = 'active' | 'inactive';
export type Role = 'admin' | 'learner';

/** LMS E-Learning course (owned by the LMS, not by E-Commerce). */
export interface Course {
  id: string;
  title: string;
  category: string;
  rating: number;
  ratingCount: number;
  learners: number;
  durationHrs: number;
  lessons: number;
  /** Thumbnail gradient seed (no images in the prototype). */
  hue: number;
}

/** FRD §4.1 — one active pricing record per course. */
export interface CoursePricing {
  id: string;
  courseId: string;
  priceType: 'free' | 'paid';
  originalPrice: number;
  discountType: DiscountType;
  discountValue: number;
  status: RecordStatus;
  updatedAt: string; // ISO
}

/** FRD §5.1 + revised application rules (§5.3): a coupon maps to one or more courses. */
export interface Coupon {
  id: string;
  code: string;
  description: string;
  discountType: CouponType;
  discountValue: number;
  /** Percentage coupons only. */
  maxCap?: number;
  /** yyyy-mm-dd, valid until end of day (tenant time zone). */
  expiry?: string;
  usageLimit?: number;
  redeemed: number;
  status: RecordStatus;
  courseIds: string[];
  createdAt: string;
}

export type DerivedCouponStatus = 'active' | 'inactive' | 'expired' | 'exhausted';

export interface CartItem {
  courseId: string;
  /** Selling price the learner saw when adding — used to detect price changes (FRD §4.3). */
  priceSeen: number;
}

export interface Cart {
  items: CartItem[];
  /** courseId → couponId. Many coupons per order, at most one per course (FRD §5.3 revised). */
  coupons: Record<string, string>;
}

export interface GstSettings {
  enabled: boolean;
  legalName: string;
  gstin: string;
  address: string;
  state: string;
  rate: number;
  sac: string;
  invoicePrefix: string;
  nextInvoiceSeq: number;
}

export interface BillingDetails {
  name: string;
  email: string;
  phone: string;
  address: string;
  state: string;
  gstin?: string;
}

/** Immutable snapshot of one purchased course (FRD §8 "store immutable price…"). */
export interface OrderLine {
  courseId: string;
  title: string;
  category: string;
  originalPrice: number;
  courseDiscount: number;
  sellingPrice: number;
  couponCode?: string;
  couponShare: number;
  taxable: number;
  gst: number;
  total: number;
}

export type PaymentStatus = 'pending' | 'success' | 'failed' | 'cancelled';
export type EnrolmentStatus = 'not-started' | 'enrolled' | 'failed';

export interface Order {
  id: string;
  createdAt: string;
  learnerName: string;
  learnerEmail: string;
  gateway: 'CC Avenue' | 'PayU';
  gatewayRef: string;
  paymentStatus: PaymentStatus;
  enrolment: EnrolmentStatus;
  lines: OrderLine[];
  coupons: { code: string; discount: number }[];
  originalTotal: number;
  courseSavings: number;
  subtotal: number;
  couponDiscount: number;
  taxable: number;
  gstRate: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
  billing: BillingDetails;
  seller: Pick<GstSettings, 'legalName' | 'gstin' | 'address' | 'state' | 'sac'>;
  invoiceNo?: string;
  invoiceDate?: string;
}

export interface TenantSettings {
  tenantName: string;
  ecommerceEnabled: boolean;
  permittedRoles: string[];
}
