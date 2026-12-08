import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { AlertTriangle, Clock, Download, Eye, FileText, IndianRupee, Receipt, RefreshCw } from 'lucide-react';
import { Button, DataTable, DropdownMenu, EmptyState, IconButton, PageHeader, Pagination, SearchBar, StatWidget, notify, type Column } from '../../components/saas';
import { FilterBar, FilterDate, FilterSelect } from '../../components/shared/FilterBar';
import { InvoiceModal } from '../../components/shared/InvoiceModal';
import { ENROLMENT_PILL, PAYMENT_PILL, StatusPill } from '../../components/shared/StatusPill';
import { exportCsv, fmtDateTime } from '../../components/shared/format';
import { inr } from '../../domain/calc';
import { useStore } from '../../domain/store';
import type { Order } from '../../domain/types';

const PAGE = 8;

/** FRD §8 admin orders list. */
export function AdminOrdersPage() {
  const store = useStore();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [pay, setPay] = useState('');
  const [enr, setEnr] = useState('');
  const [coupon, setCoupon] = useState('');
  const [course, setCourse] = useState('');
  const [page, setPage] = useState(1);
  const [invoice, setInvoice] = useState<Order | null>(null);

  const rows = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return [...store.orders]
      .filter((o) =>
        (!ql || [o.id, o.learnerName, o.learnerEmail, o.gatewayRef].some((v) => v.toLowerCase().includes(ql))) &&
        (!from || o.createdAt.slice(0, 10) >= from) && (!to || o.createdAt.slice(0, 10) <= to) &&
        (!pay || o.paymentStatus === pay) && (!enr || o.enrolment === enr) &&
        (!coupon || o.coupons.some((c) => c.code === coupon)) && (!course || o.lines.some((l) => l.courseId === course)))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [store.orders, q, from, to, pay, enr, coupon, course]);

  const paid = store.orders.filter((o) => o.paymentStatus === 'success');
  const reset = (fn: (v: string) => void) => (v: string) => { fn(v); setPage(1); };
  const usedCoupons = [...new Set(store.orders.flatMap((o) => o.coupons.map((c) => c.code)))];
  const soldCourses = [...new Set(store.orders.flatMap((o) => o.lines.map((l) => l.courseId)))];

  const columns: Column<Order>[] = [
    { key: 'id', header: 'Order ID', cell: (o) => <span className="font-mono font-semibold text-[#111827]">{o.id}</span> },
    { key: 'learner', header: 'Learner', cell: (o) => <><span className="font-semibold text-[#111827]">{o.learnerName}</span><span className="block text-[12px] text-[#6B7280]">{o.learnerEmail}</span></> },
    { key: 'date', header: 'Date', cell: (o) => <span className="whitespace-nowrap">{fmtDateTime(o.createdAt)}</span> },
    { key: 'items', header: 'Courses', align: 'center', cell: (o) => o.lines.length },
    { key: 'coupons', header: 'Coupons', cell: (o) => (o.coupons.length ? <span className="font-mono text-[12px]">{o.coupons.map((c) => c.code).join(', ')}</span> : '—') },
    { key: 'amount', header: 'Amount', align: 'right', cell: (o) => <span className="font-semibold tabular-nums text-[#111827]">{inr(o.total)}</span> },
    { key: 'pay', header: 'Payment', cell: (o) => <StatusPill tone={PAYMENT_PILL[o.paymentStatus].tone}>{PAYMENT_PILL[o.paymentStatus].label}</StatusPill> },
    { key: 'enr', header: 'Enrolment', cell: (o) => <StatusPill tone={ENROLMENT_PILL[o.enrolment].tone}>{ENROLMENT_PILL[o.enrolment].label}</StatusPill> },
    {
      key: 'actions', header: 'Actions', align: 'right', cell: (o) => (
        <div className="flex items-center justify-end gap-1">
          <IconButton variant="table" label={`View ${o.id}`} icon={<Eye />} onClick={() => navigate(`/admin/orders/${o.id}`)} />
          <DropdownMenu
            trigger={<IconButton variant="table" label={`More actions for ${o.id}`} icon={<span aria-hidden className="text-base leading-none">⋯</span>} />}
            items={[
              { label: 'Download invoice', icon: <FileText />, disabled: !o.invoiceNo, onSelect: () => setInvoice(o) },
              { label: 'Reconcile payment', icon: <Clock />, disabled: o.paymentStatus !== 'pending', onSelect: () => navigate(`/admin/orders/${o.id}`) },
              {
                label: 'Retry enrolment', icon: <RefreshCw />, disabled: !(o.paymentStatus === 'success' && o.enrolment === 'failed'),
                onSelect: () => { store.retryEnrolment(o.id); notify.success(`${o.learnerName} enrolled`); },
              },
            ]}
          />
        </div>
      ),
    },
  ];

  const onExport = () => exportCsv('orders.csv',
    ['Order ID', 'Learner', 'Email', 'Date', 'Courses', 'Coupons', 'Taxable', 'GST', 'Total', 'Payment', 'Enrolment', 'Gateway', 'Gateway Ref', 'Invoice'],
    rows.map((o) => [o.id, o.learnerName, o.learnerEmail, o.createdAt, o.lines.map((l) => l.title).join('; '), o.coupons.map((c) => c.code).join('; '), o.taxable, o.cgst + o.sgst + o.igst, o.total, o.paymentStatus, o.enrolment, o.gateway, o.gatewayRef, o.invoiceNo ?? '']));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Orders" breadcrumbs={[{ label: 'E-Commerce' }, { label: 'Orders' }]}
        actions={<Button variant="secondary" leftIcon={<Download />} onClick={onExport}>Export CSV</Button>} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatWidget label="Total orders" value={store.orders.length} icon={Receipt} tone="orange" />
        <StatWidget label="Paid revenue (incl. GST)" value={inr(paid.reduce((a, o) => a + o.total, 0))} icon={IndianRupee} tone="green" hint={`${paid.length} paid orders`} />
        <StatWidget label="Pending reconciliation" value={store.orders.filter((o) => o.paymentStatus === 'pending').length} icon={Clock} tone="amber" />
        <StatWidget label="Enrolment failures" value={store.orders.filter((o) => o.enrolment === 'failed').length} icon={AlertTriangle} tone="pink" />
      </div>

      <DataTable
        caption="Orders"
        columns={columns}
        rows={rows.slice((page - 1) * PAGE, page * PAGE)}
        rowKey={(o) => o.id}
        density="compact"
        filters={
          <FilterBar>
            <div className="w-[260px]"><SearchBar label="Search order, learner or gateway reference" placeholder="Order ID, learner, gateway ref…" value={q} onChange={reset(setQ)} /></div>
            <FilterDate label="From" value={from} onChange={reset(setFrom)} />
            <FilterDate label="To" value={to} onChange={reset(setTo)} />
            <FilterSelect label="Payment" value={pay} onChange={reset(setPay)} options={(['success', 'pending', 'failed', 'cancelled'] as const).map((s) => ({ value: s, label: PAYMENT_PILL[s].label }))} />
            <FilterSelect label="Order status" value={enr} onChange={reset(setEnr)} options={(['enrolled', 'failed', 'not-started'] as const).map((s) => ({ value: s, label: ENROLMENT_PILL[s].label }))} />
            <FilterSelect label="Coupon" value={coupon} onChange={reset(setCoupon)} options={usedCoupons.map((c) => ({ value: c, label: c }))} />
            <FilterSelect label="Course" value={course} onChange={reset(setCourse)} options={soldCourses.map((id) => ({ value: id, label: store.course(id)?.title ?? id }))} />
          </FilterBar>
        }
        empty={<EmptyState icon={Receipt} title="No orders found" description="Try a different search or filter." />}
        footer={<Pagination page={page} pageSize={PAGE} total={rows.length} onPageChange={setPage} itemLabel="orders" />}
      />
      {invoice && <InvoiceModal order={invoice} onClose={() => setInvoice(null)} />}
    </div>
  );
}
