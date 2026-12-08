import type { Coupon, Course, CoursePricing, GstSettings, Order, TenantSettings } from './types';

export const CATEGORIES = ['Technology', 'Business', 'Design', 'Marketing', 'Healthcare', 'Leadership'];

export const INDIAN_STATES = [
  'Andhra Pradesh', 'Assam', 'Bihar', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Karnataka', 'Kerala',
  'Madhya Pradesh', 'Maharashtra', 'Odisha', 'Punjab', 'Rajasthan', 'Tamil Nadu', 'Telangana',
  'Uttar Pradesh', 'West Bengal',
];

export const COURSES: Course[] = [
  { id: 'c1', title: 'React & TypeScript Mastery', category: 'Technology', rating: 4.7, ratingCount: 312, learners: 1840, durationHrs: 14, lessons: 42, hue: 24 },
  { id: 'c2', title: 'Python for Data Science', category: 'Technology', rating: 4.6, ratingCount: 528, learners: 2630, durationHrs: 18, lessons: 55, hue: 200 },
  { id: 'c3', title: 'AWS Cloud Practitioner', category: 'Technology', rating: 4.5, ratingCount: 201, learners: 990, durationHrs: 11, lessons: 30, hue: 38 },
  { id: 'c4', title: 'Node.js Backend Development', category: 'Technology', rating: 4.4, ratingCount: 143, learners: 760, durationHrs: 12, lessons: 36, hue: 140 },
  { id: 'c5', title: 'Business Strategy Fundamentals', category: 'Business', rating: 4.3, ratingCount: 97, learners: 540, durationHrs: 6, lessons: 18, hue: 260 },
  { id: 'c6', title: 'Financial Accounting Basics', category: 'Business', rating: 4.2, ratingCount: 88, learners: 410, durationHrs: 8, lessons: 24, hue: 170 },
  { id: 'c7', title: 'UI/UX Design Principles', category: 'Design', rating: 4.8, ratingCount: 402, learners: 2100, durationHrs: 10, lessons: 32, hue: 320 },
  { id: 'c8', title: 'Figma Advanced Techniques', category: 'Design', rating: 4.6, ratingCount: 175, learners: 880, durationHrs: 7, lessons: 21, hue: 290 },
  { id: 'c9', title: 'Digital Marketing Essentials', category: 'Marketing', rating: 4.1, ratingCount: 66, learners: 350, durationHrs: 5, lessons: 15, hue: 10 },
  { id: 'c10', title: 'SEO & Content Strategy', category: 'Marketing', rating: 4.2, ratingCount: 54, learners: 300, durationHrs: 6, lessons: 19, hue: 55 },
  { id: 'c11', title: 'Medical Terminology 101', category: 'Healthcare', rating: 4.5, ratingCount: 120, learners: 640, durationHrs: 4, lessons: 12, hue: 185 },
  { id: 'c12', title: 'Leadership Essentials', category: 'Leadership', rating: 4.7, ratingCount: 230, learners: 1250, durationHrs: 9, lessons: 26, hue: 15 },
  { id: 'c13', title: 'Business Communication', category: 'Leadership', rating: 4.4, ratingCount: 160, learners: 905, durationHrs: 5, lessons: 14, hue: 225 },
  { id: 'c14', title: 'Workplace Safety Basics', category: 'Healthcare', rating: 4.0, ratingCount: 42, learners: 1500, durationHrs: 2, lessons: 6, hue: 100 },
];

export const PRICING: CoursePricing[] = [
  { id: 'p1', courseId: 'c12', priceType: 'paid', originalPrice: 3000, discountType: 'percentage', discountValue: 20, status: 'active', updatedAt: '2026-11-20T10:15:00' },
  { id: 'p2', courseId: 'c13', priceType: 'paid', originalPrice: 2000, discountType: 'flat', discountValue: 500, status: 'active', updatedAt: '2026-11-21T09:00:00' },
  { id: 'p3', courseId: 'c1', priceType: 'paid', originalPrice: 4999, discountType: 'percentage', discountValue: 20, status: 'active', updatedAt: '2026-11-02T12:30:00' },
  { id: 'p4', courseId: 'c2', priceType: 'paid', originalPrice: 3999, discountType: 'none', discountValue: 0, status: 'active', updatedAt: '2026-10-28T16:45:00' },
  { id: 'p5', courseId: 'c7', priceType: 'paid', originalPrice: 3299, discountType: 'flat', discountValue: 300, status: 'active', updatedAt: '2026-11-11T11:00:00' },
  { id: 'p6', courseId: 'c5', priceType: 'paid', originalPrice: 2999, discountType: 'none', discountValue: 0, status: 'inactive', updatedAt: '2026-09-30T08:20:00' },
  { id: 'p7', courseId: 'c9', priceType: 'paid', originalPrice: 1999, discountType: 'percentage', discountValue: 15, status: 'active', updatedAt: '2026-11-05T14:10:00' },
  { id: 'p8', courseId: 'c14', priceType: 'free', originalPrice: 0, discountType: 'none', discountValue: 0, status: 'active', updatedAt: '2026-10-01T09:00:00' },
];

export const COUPONS: Coupon[] = [
  { id: 'cp1', code: 'SAVE10', description: '10% off leadership courses', discountType: 'percentage', discountValue: 10, expiry: '2027-03-31', usageLimit: 200, redeemed: 47, status: 'active', courseIds: ['c12', 'c13'], createdAt: '2026-10-01' },
  { id: 'cp2', code: 'SAVE20', description: 'Tech courses — 20% off, up to ₹1,500', discountType: 'percentage', discountValue: 20, maxCap: 1500, expiry: '2027-01-31', usageLimit: 100, redeemed: 12, status: 'active', courseIds: ['c1', 'c2'], createdAt: '2026-10-12' },
  { id: 'cp3', code: 'FLAT300', description: 'Flat ₹300 off design and marketing', discountType: 'flat', discountValue: 300, redeemed: 5, status: 'active', courseIds: ['c7', 'c9'], createdAt: '2026-11-01' },
  { id: 'cp4', code: 'LEAD500', description: 'Leadership Essentials launch offer', discountType: 'flat', discountValue: 500, expiry: '2026-12-31', usageLimit: 1, redeemed: 0, status: 'active', courseIds: ['c12'], createdAt: '2026-11-15' },
  { id: 'cp5', code: 'DIWALI25', description: 'Festive sale', discountType: 'percentage', discountValue: 25, expiry: '2026-11-05', usageLimit: 300, redeemed: 188, status: 'active', courseIds: ['c1', 'c7'], createdAt: '2026-10-15' },
  { id: 'cp6', code: 'FIRST50', description: 'First 50 learners', discountType: 'flat', discountValue: 250, usageLimit: 50, redeemed: 50, status: 'active', courseIds: ['c2'], createdAt: '2026-09-01' },
  { id: 'cp7', code: 'PILOT15', description: 'Internal pilot — paused', discountType: 'percentage', discountValue: 15, redeemed: 0, status: 'inactive', courseIds: ['c13'], createdAt: '2026-11-25' },
];

export const GST: GstSettings = {
  enabled: true,
  legalName: 'Demo Learning Tenant Pvt Ltd',
  gstin: '33ABCDE1234F1Z5',
  address: '12, Anna Salai, Chennai 600002',
  state: 'Tamil Nadu',
  rate: 18,
  sac: '999293',
  invoicePrefix: 'INV/26-27/',
  nextInvoiceSeq: 4,
};

export const TENANT: TenantSettings = {
  tenantName: 'Demo Learning Tenant',
  ecommerceEnabled: true,
  permittedRoles: ['Tenant Admin', 'Finance Admin'],
};

const seller = { legalName: GST.legalName, gstin: GST.gstin, address: GST.address, state: GST.state, sac: GST.sac };
const buyer = { name: 'Priya Sharma', email: 'priya.sharma@example.com', phone: '9876543210', address: '4th Cross, Indiranagar, Bengaluru', state: 'Karnataka' };

export const ORDERS: Order[] = [
  {
    id: 'ORD-260001', createdAt: '2026-11-22T10:42:00', learnerName: buyer.name, learnerEmail: buyer.email, gateway: 'CC Avenue', gatewayRef: 'CCA88213409',
    paymentStatus: 'success', enrolment: 'enrolled',
    lines: [{ courseId: 'c7', title: 'UI/UX Design Principles', category: 'Design', originalPrice: 3299, courseDiscount: 300, sellingPrice: 2999, couponCode: 'FLAT300', couponShare: 300, taxable: 2699, gst: 485.82, total: 3184.82 }],
    coupons: [{ code: 'FLAT300', discount: 300 }], originalTotal: 3299, courseSavings: 300, subtotal: 2999, couponDiscount: 300, taxable: 2699, gstRate: 18, cgst: 0, sgst: 0, igst: 485.82, total: 3184.82,
    billing: buyer, seller, invoiceNo: 'INV/26-27/0001', invoiceDate: '2026-11-22',
  },
  {
    id: 'ORD-260002', createdAt: '2026-11-28T18:05:00', learnerName: 'Arjun Mehta', learnerEmail: 'arjun.mehta@example.com', gateway: 'PayU', gatewayRef: 'PAYU5521907',
    paymentStatus: 'success', enrolment: 'failed',
    lines: [{ courseId: 'c2', title: 'Python for Data Science', category: 'Technology', originalPrice: 3999, courseDiscount: 0, sellingPrice: 3999, couponCode: 'SAVE20', couponShare: 799.8, taxable: 3199.2, gst: 575.86, total: 3775.06 }],
    coupons: [{ code: 'SAVE20', discount: 799.8 }], originalTotal: 3999, courseSavings: 0, subtotal: 3999, couponDiscount: 799.8, taxable: 3199.2, gstRate: 18, cgst: 287.93, sgst: 287.93, igst: 0, total: 3775.06,
    billing: { name: 'Arjun Mehta', email: 'arjun.mehta@example.com', phone: '9123456780', address: 'T. Nagar, Chennai', state: 'Tamil Nadu' }, seller, invoiceNo: 'INV/26-27/0002', invoiceDate: '2026-11-28',
  },
  {
    id: 'ORD-260003', createdAt: '2026-12-03T09:12:00', learnerName: 'Kavya Nair', learnerEmail: 'kavya.nair@example.com', gateway: 'CC Avenue', gatewayRef: 'CCA88219977',
    paymentStatus: 'pending', enrolment: 'not-started',
    lines: [{ courseId: 'c12', title: 'Leadership Essentials', category: 'Leadership', originalPrice: 3000, courseDiscount: 600, sellingPrice: 2400, couponShare: 0, taxable: 2400, gst: 432, total: 2832 }],
    coupons: [], originalTotal: 3000, courseSavings: 600, subtotal: 2400, couponDiscount: 0, taxable: 2400, gstRate: 18, cgst: 0, sgst: 0, igst: 432, total: 2832,
    billing: { name: 'Kavya Nair', email: 'kavya.nair@example.com', phone: '9988776655', address: 'Kakkanad, Kochi', state: 'Kerala' }, seller,
  },
  {
    id: 'ORD-260004', createdAt: '2026-12-05T15:30:00', learnerName: buyer.name, learnerEmail: buyer.email, gateway: 'PayU', gatewayRef: 'PAYU5523310',
    paymentStatus: 'failed', enrolment: 'not-started',
    lines: [{ courseId: 'c9', title: 'Digital Marketing Essentials', category: 'Marketing', originalPrice: 1999, courseDiscount: 299.85, sellingPrice: 1699.15, couponShare: 0, taxable: 1699.15, gst: 305.85, total: 2005 }],
    coupons: [], originalTotal: 1999, courseSavings: 299.85, subtotal: 1699.15, couponDiscount: 0, taxable: 1699.15, gstRate: 18, cgst: 0, sgst: 0, igst: 305.85, total: 2005,
    billing: buyer, seller,
  },
  {
    id: 'ORD-260005', createdAt: '2026-12-06T11:02:00', learnerName: 'Rahul Verma', learnerEmail: 'rahul.verma@example.com', gateway: 'CC Avenue', gatewayRef: 'CCA88224410',
    paymentStatus: 'success', enrolment: 'enrolled',
    lines: [
      { courseId: 'c12', title: 'Leadership Essentials', category: 'Leadership', originalPrice: 3000, courseDiscount: 600, sellingPrice: 2400, couponCode: 'SAVE10', couponShare: 240, taxable: 2160, gst: 388.8, total: 2548.8 },
      { courseId: 'c13', title: 'Business Communication', category: 'Leadership', originalPrice: 2000, courseDiscount: 500, sellingPrice: 1500, couponCode: 'SAVE10', couponShare: 150, taxable: 1350, gst: 243, total: 1593 },
    ],
    coupons: [{ code: 'SAVE10', discount: 390 }], originalTotal: 5000, courseSavings: 1100, subtotal: 3900, couponDiscount: 390, taxable: 3510, gstRate: 18, cgst: 0, sgst: 0, igst: 631.8, total: 4141.8,
    billing: { name: 'Rahul Verma', email: 'rahul.verma@example.com', phone: '9000012345', address: 'Andheri East, Mumbai', state: 'Maharashtra' }, seller, invoiceNo: 'INV/26-27/0003', invoiceDate: '2026-12-06',
  },
];

/** Demo learner's existing enrolments (blocks repurchase — FRD §7). */
export const LEARNER_ENROLMENTS = ['c7'];
export const DEMO_LEARNER = { name: 'Priya Sharma', email: 'priya.sharma@example.com' };
