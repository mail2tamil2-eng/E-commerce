import { createBrowserRouter, Navigate } from 'react-router';
import { Layout } from './components/shared/Layout';
import { CoursePricingPage } from './pages/admin/CoursePricingPage';
import { CouponManagementPage } from './pages/admin/CouponManagementPage';
import { AdminOrdersPage } from './pages/admin/AdminOrdersPage';
import { GstInvoicesPage } from './pages/admin/GstInvoicesPage';
import { EcommerceSettingsPage } from './pages/admin/EcommerceSettingsPage';
import { OnHoldPage } from './pages/OnHoldPage';
import { CataloguePage } from './pages/learner/CataloguePage';
import { CartPage } from './pages/learner/CartPage';
import { CheckoutPage } from './pages/learner/CheckoutPage';
import { PaymentPage } from './pages/learner/PaymentPage';
import { MyOrdersPage } from './pages/learner/MyOrdersPage';
import { OrderDetailsPage } from './pages/OrderDetailsPage';
import { ADMIN_ONLY } from './config';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <Navigate to="/admin/pricing" replace /> },
      { path: 'admin/pricing', element: <CoursePricingPage /> },
      { path: 'admin/coupons', element: <CouponManagementPage /> },
      { path: 'admin/orders', element: <AdminOrdersPage /> },
      { path: 'admin/orders/:orderId', element: <OrderDetailsPage audience="admin" /> },
      { path: 'admin/gst', element: <GstInvoicesPage /> },
      { path: 'admin/settings', element: <EcommerceSettingsPage /> },
      ...(ADMIN_ONLY ? [] : [
        { path: 'on-hold/:feature', element: <OnHoldPage /> },
        { path: 'learn/courses', element: <CataloguePage /> },
        { path: 'learn/cart', element: <CartPage /> },
        { path: 'learn/checkout', element: <CheckoutPage /> },
        { path: 'learn/payment/:orderId', element: <PaymentPage /> },
        { path: 'learn/orders', element: <MyOrdersPage /> },
        { path: 'learn/orders/:orderId', element: <OrderDetailsPage audience="learner" /> },
      ]),
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);
