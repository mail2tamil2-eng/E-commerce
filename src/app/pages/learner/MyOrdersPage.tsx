import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Eye, FileText, Receipt } from 'lucide-react';
import { Button, DataTable, EmptyState, IconButton, PageHeader, type Column } from '../../components/saas';
import { HoldNote } from '../../components/shared/HoldNote';
import { InvoiceModal } from '../../components/shared/InvoiceModal';
import { PAYMENT_PILL, StatusPill } from '../../components/shared/StatusPill';
import { fmtDate } from '../../components/shared/format';
import { inr } from '../../domain/calc';
import { DEMO_LEARNER } from '../../domain/seed';
import { useStore } from '../../domain/store';
import type { Order } from '../../domain/types';

/** FRD §8 My Orders (Request Refund is on hold). */
export function MyOrdersPage() {
  const store = useStore();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState<Order | null>(null);
  const rows = store.orders.filter((o) => o.learnerEmail === DEMO_LEARNER.email).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const columns: Column<Order>[] = [
    { key: 'id', header: 'Order ID', cell: (o) => <span className="font-mono font-semibold text-[#111827]">{o.id}</span> },
    { key: 'date', header: 'Date', cell: (o) => fmtDate(o.createdAt) },
    { key: 'items', header: 'Courses', cell: (o) => <span title={o.lines.map((l) => l.title).join(', ')}>{o.lines.length} course{o.lines.length > 1 ? 's' : ''}</span> },
    { key: 'amount', header: 'Amount', align: 'right', cell: (o) => <span className="font-semibold tabular-nums text-[#111827]">{inr(o.total)}</span> },
    { key: 'status', header: 'Payment', cell: (o) => <StatusPill tone={PAYMENT_PILL[o.paymentStatus].tone}>{PAYMENT_PILL[o.paymentStatus].label}</StatusPill> },
    {
      key: 'invoice', header: 'Invoice', cell: (o) => (o.invoiceNo
        ? <Button variant="link" size="sm" leftIcon={<FileText />} onClick={() => setInvoice(o)}>{o.invoiceNo}</Button>
        : <span className="text-[#6B7280]">—</span>),
    },
    { key: 'view', header: 'Actions', align: 'right', cell: (o) => <IconButton variant="table" label={`View details of ${o.id}`} icon={<Eye />} onClick={() => navigate(`/learn/orders/${o.id}`)} /> },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="My Orders" breadcrumbs={[{ label: 'Learning' }, { label: 'My Orders' }]} />
      <HoldNote>Request Refund and My Refunds are waiting for PM confirmation.</HoldNote>
      <DataTable
        caption="My orders"
        columns={columns}
        rows={rows}
        rowKey={(o) => o.id}
        density="compact"
        empty={<EmptyState icon={Receipt} title="No orders yet" description="Courses you buy will show up here." action={<Button onClick={() => navigate('/learn/courses')}>Browse courses</Button>} />}
      />
      {invoice && <InvoiceModal order={invoice} onClose={() => setInvoice(null)} />}
    </div>
  );
}
