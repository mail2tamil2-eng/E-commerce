import { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import {
  BadgePercent, BookOpen, Boxes, FileText, Home, IndianRupee, Receipt, RotateCcw, Settings, ShoppingCart, Undo2,
} from 'lucide-react';
import { AppHeader, AppSidebar, type NavGroup } from '../saas';
import { cn } from '../ui/utils';
import { useStore } from '../../domain/store';
import { ADMIN_ONLY } from '../../config';
import type { Role } from '../../domain/types';
import logo from '../../../assets/axle-korp-logo.jpg';
import mark from '../../../assets/axle-mark.svg';

const ADMIN_NAV: NavGroup[] = [
  {
    title: 'E-Commerce',
    items: [
      { id: '/admin/pricing', label: 'Course Pricing', icon: IndianRupee },
      { id: '/admin/coupons', label: 'Coupons', icon: BadgePercent },
      { id: '/admin/orders', label: 'Orders', icon: Receipt },
      { id: '/admin/gst', label: 'GST & Invoices', icon: FileText },
      { id: '/admin/settings', label: 'Settings', icon: Settings },
    ],
  },
  ...(ADMIN_ONLY ? [] : [{
    title: 'Awaiting PM confirmation',
    items: [
      { id: '/on-hold/bundles', label: 'Bundles', icon: Boxes, tag: 'On hold' },
      { id: '/on-hold/refunds', label: 'Refunds', icon: RotateCcw, tag: 'On hold' },
      { id: '/on-hold/homepage', label: 'Pre-login Homepage', icon: Home, tag: 'On hold' },
    ],
  }]),
];

function learnerNav(cartCount: number): NavGroup[] {
  return [
    {
      title: 'Learning',
      items: [
        { id: '/learn/courses', label: 'Browse Courses', icon: BookOpen },
        { id: '/learn/cart', label: 'My Cart', icon: ShoppingCart, badge: cartCount || undefined },
        { id: '/learn/orders', label: 'My Orders', icon: Receipt },
      ],
    },
    {
      title: 'Awaiting PM confirmation',
      items: [{ id: '/on-hold/my-refunds', label: 'My Refunds', icon: Undo2, tag: 'On hold' }],
    },
  ];
}

function RoleSwitch({ role, onChange }: { role: Role; onChange: (r: Role) => void }) {
  return (
    <div role="radiogroup" aria-label="View as" className="flex items-center rounded-[10px] bg-[#F3F4F6] p-1">
      {(['admin', 'learner'] as const).map((r) => (
        <button
          key={r}
          type="button"
          role="radio"
          aria-checked={role === r}
          onClick={() => onChange(r)}
          className={cn(
            'h-8 rounded-[7px] px-3 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C]',
            role === r ? 'bg-white text-[#111827] shadow-sm' : 'text-[#4B5563] hover:text-[#111827]',
          )}
        >
          {r === 'admin' ? 'Tenant Admin' : 'Learner'}
        </button>
      ))}
    </div>
  );
}

export function Layout() {
  const store = useStore();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  // Admin-only build: never show the learner view, even if it was saved in localStorage.
  useEffect(() => { if (ADMIN_ONLY && store.role !== 'admin') store.setRole('admin'); }, [store]);

  const groups = store.role === 'admin' ? ADMIN_NAV : learnerNav(store.cartCount);
  const ids = groups.flatMap((g) => g.items.map((i) => i.id));
  const activeId = ids.filter((id) => pathname.startsWith(id)).sort((a, b) => b.length - a.length)[0] ?? '';

  const switchRole = (r: Role) => {
    store.setRole(r);
    navigate(r === 'admin' ? '/admin/pricing' : '/learn/courses');
  };

  return (
    <div className="flex h-full bg-[#F9FAFB] text-[#111827]">
      <AppSidebar
        groups={groups}
        activeId={activeId}
        onNavigate={(id) => navigate(id)}
        collapsed={collapsed}
        onToggleCollapsed={() => setCollapsed((v) => !v)}
        logo={<img src={logo} alt="Axle KORP" className="h-9 w-auto" />}
        logoMark={<img src={mark} alt="Axle KORP" className="size-8" />}
        footer={<span>{store.tenant.tenantName}</span>}
        footerCollapsed={<span aria-hidden>·</span>}
        className="shrink-0"
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader
          userName={store.role === 'admin' ? 'Meera Iyer' : 'Priya Sharma'}
          userRole={store.role === 'admin' ? 'Tenant Admin' : 'Learner'}
          showSearch={false}
          notificationCount={store.role === 'admin' ? 2 : 0}
          actions={
            <>
              {!ADMIN_ONLY && (
                <>
                  <span className="text-[13px] text-[#6B7280]">View as</span>
                  <RoleSwitch role={store.role} onChange={switchRole} />
                </>
              )}
              {store.role === 'learner' && (
                <button
                  type="button"
                  onClick={() => navigate('/learn/cart')}
                  aria-label={`Cart, ${store.cartCount} item${store.cartCount === 1 ? '' : 's'}`}
                  className="relative rounded-lg p-2 transition-colors hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C]"
                >
                  <ShoppingCart className="size-5 text-gray-600" />
                  {store.cartCount > 0 && (
                    <span aria-hidden className="absolute -right-0.5 -top-0.5 flex min-w-[18px] items-center justify-center rounded-full bg-primary-gradient px-1 text-[11px] font-bold leading-[18px] text-[#111827]">
                      {store.cartCount}
                    </span>
                  )}
                </button>
              )}
            </>
          }
        />
        <main className="min-w-0 flex-1 overflow-y-auto">
          <div className="mx-auto max-w-[1280px] px-8 py-7">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
