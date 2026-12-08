import { Fragment, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { FileText, RefreshCw, ShieldCheck } from 'lucide-react';
import { Button, EmptyState, Modal, PageHeader, notify } from '../components/saas';
import { HoldNote } from '../components/shared/HoldNote';
import { InvoiceModal } from '../components/shared/InvoiceModal';
import { ENROLMENT_PILL, PAYMENT_PILL, StatusPill } from '../components/shared/StatusPill';
import { fmtDateTime } from '../components/shared/format';
import { inr } from '../domain/calc';
import { useStore } from '../domain/store';

export function OrderDetailsPage({ audience }: { audience: 'admin' | 'learner' }) {
  const { orderId = '' } = useParams();
  const store = useStore();
  const navigate = useNavigate();
  const order = store.orders.find((o) => o.id === orderId);
  const [invoice, setInvoice] = useState(false);
  const [reconcile, setReconcile] = useState(false);
  const back = audience === 'admin' ? '/admin/orders' : '/learn/orders';

  if (!order) return <EmptyState title="Order not found" action={<Button onClick={() => navigate(back)}>Back to orders</Button>} />;
  const pay = PAYMENT_PILL[order.paymentStatus];
  const enr = ENROLMENT_PILL[order.enrolment];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={`Order ${order.id}`}
        badge={<StatusPill tone={pay.tone}>{pay.label}</StatusPill>}
        onBack={() => navigate(back)}
        breadcrumbs={[{ label: audience === 'admin' ? 'Orders' : 'My Orders', onClick: () => navigate(back) }, { label: order.id }]}
        actions={
          <>
            {audience === 'admin' && order.paymentStatus === 'pending' && <Button variant="secondary" leftIcon={<ShieldCheck />} onClick={() => setReconcile(true)}>Reconcile payment</Button>}
            {audience === 'admin' && order.paymentStatus === 'success' && order.enrolment === 'failed' && (
              <Button variant="secondary" leftIcon={<RefreshCw />} onClick={() => { store.retryEnrolment(order.id); notify.success(`${order.learnerName} enrolled in ${order.lines.length} course(s)`); }}>Retry enrolment</Button>
            )}
            {order.invoiceNo && <Button leftIcon={<FileText />} onClick={() => setInvoice(true)}>View invoice</Button>}
          </>
        }
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_340px]">
        <section aria-labelledby="lines-h" className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <h2 id="lines-h" className="m-0 px-6 py-4 text-base font-bold text-[#111827]">Purchased courses ({order.lines.length})</h2>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[13px]">
              <thead>
                <tr className="border-y border-gray-100 bg-gray-50 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                  <th className="px-6 py-2.5">Course</th><th className="px-3 py-2.5 text-right">Original</th><th className="px-3 py-2.5 text-right">Course disc.</th>
                  <th className="px-3 py-2.5 text-right">Coupon</th><th className="px-3 py-2.5 text-right">Taxable</th><th className="px-3 py-2.5 text-right">GST</th><th className="px-6 py-2.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {order.lines.map((l) => (
                  <tr key={l.courseId} className="border-b border-gray-100 last:border-0">
                    <td className="px-6 py-3"><span className="font-semibold text-[#111827]">{l.title}</span><span className="block text-[12px] text-[#6B7280]">{l.category}</span></td>
                    <td className="px-3 py-3 text-right tabular-nums">{inr(l.originalPrice)}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{l.courseDiscount ? `−${inr(l.courseDiscount)}` : '—'}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{l.couponCode ? <><span className="font-mono text-[12px]">{l.couponCode}</span> −{inr(l.couponShare)}</> : '—'}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{inr(l.taxable)}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{inr(l.gst)}</td>
                    <td className="px-6 py-3 text-right font-semibold tabular-nums">{inr(l.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <dl className="m-0 ml-auto grid max-w-sm grid-cols-2 gap-y-1.5 border-t border-gray-100 px-6 py-4 text-[13px]">
            <dt className="text-[#4B5563]">Original price</dt><dd className="m-0 text-right tabular-nums">{inr(order.originalTotal)}</dd>
            <dt className="text-[#4B5563]">Course discounts</dt><dd className="m-0 text-right tabular-nums">−{inr(order.courseSavings)}</dd>
            {order.coupons.map((c) => <Fragment key={c.code}><dt className="text-[#4B5563]">Coupon <span className="font-mono">{c.code}</span></dt><dd className="m-0 text-right tabular-nums">−{inr(c.discount)}</dd></Fragment>)}
            <dt className="text-[#4B5563]">Taxable value</dt><dd className="m-0 text-right tabular-nums">{inr(order.taxable)}</dd>
            {order.igst ? <><dt className="text-[#4B5563]">IGST ({order.gstRate}%)</dt><dd className="m-0 text-right tabular-nums">{inr(order.igst)}</dd></> : <>
              <dt className="text-[#4B5563]">CGST + SGST ({order.gstRate}%)</dt><dd className="m-0 text-right tabular-nums">{inr(order.cgst + order.sgst)}</dd></>}
            <dt className="font-bold">Total</dt><dd className="m-0 text-right text-base font-bold tabular-nums">{inr(order.total)}</dd>
          </dl>
        </section>

        <div className="flex flex-col gap-4">
          <section className="rounded-2xl border border-gray-100 bg-white p-5 text-[13px] shadow-sm">
            <h2 className="m-0 mb-3 text-[14px] font-bold">Payment</h2>
            <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
              <dt className="text-[#4B5563]">Placed on</dt><dd className="m-0 text-right">{fmtDateTime(order.createdAt)}</dd>
              <dt className="text-[#4B5563]">Gateway</dt><dd className="m-0 text-right">{order.gateway}</dd>
              <dt className="text-[#4B5563]">Reference</dt><dd className="m-0 text-right font-mono">{order.gatewayRef}</dd>
              <dt className="text-[#4B5563]">Payment</dt><dd className="m-0 text-right"><StatusPill tone={pay.tone}>{pay.label}</StatusPill></dd>
              <dt className="text-[#4B5563]">Enrolment</dt><dd className="m-0 text-right"><StatusPill tone={enr.tone}>{enr.label}</StatusPill></dd>
              <dt className="text-[#4B5563]">Invoice</dt><dd className="m-0 text-right font-mono">{order.invoiceNo ?? '—'}</dd>
            </dl>
          </section>
          <section className="rounded-2xl border border-gray-100 bg-white p-5 text-[13px] shadow-sm">
            <h2 className="m-0 mb-3 text-[14px] font-bold">Billed to</h2>
            <p className="m-0 font-semibold">{order.billing.name}</p>
            <p className="m-0 text-[#4B5563]">{order.billing.email} · {order.billing.phone}</p>
            <p className="m-0 text-[#4B5563]">{order.billing.address}, {order.billing.state}</p>
            {order.billing.gstin && <p className="m-0 font-mono text-[#4B5563]">GSTIN {order.billing.gstin}</p>}
          </section>
          {audience === 'learner' && order.paymentStatus === 'success' && <HoldNote>Request Refund is waiting for PM confirmation.</HoldNote>}
        </div>
      </div>

      {invoice && <InvoiceModal order={order} onClose={() => setInvoice(false)} />}

      <Modal
        open={reconcile}
        onOpenChange={setReconcile}
        tone="info"
        title="Reconcile payment"
        description={`Check ${order.gatewayRef} with ${order.gateway} before confirming. Never mark a payment successful without gateway verification.`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setReconcile(false)}>Close</Button>
            <Button variant="secondary" onClick={() => { store.confirmPayment(order.id, 'failed'); notify.info('Gateway reports failed — order marked Failed'); setReconcile(false); }}>Gateway: failed</Button>
            <Button onClick={() => { const r = store.confirmPayment(order.id, 'success'); r.ok ? notify.success('Gateway confirmed — order paid, invoice issued, learner enrolled') : notify.error(r.message); setReconcile(false); }}>Gateway: paid</Button>
          </>
        }
      >
        <p className="m-0">Prototype: choose what the gateway’s status check returns. With a backend, this button would call the gateway’s status API.</p>
      </Modal>
    </div>
  );
}
