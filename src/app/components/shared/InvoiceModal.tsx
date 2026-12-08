import { Printer } from 'lucide-react';
import { Button, Modal } from '../saas';
import { inr } from '../../domain/calc';
import type { Order } from '../../domain/types';
import { fmtDate } from './format';

/** GST tax invoice (FRD §9). "Download PDF" uses the browser's Save as PDF from the print dialog. */
export function InvoiceModal({ order, onClose }: { order: Order | null; onClose: () => void }) {
  if (!order) return null;
  const intra = order.igst === 0;
  return (
    <Modal
      open
      onOpenChange={(o) => !o && onClose()}
      size="xl"
      title={`Tax invoice ${order.invoiceNo ?? ''}`}
      description={`Order ${order.id}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Close</Button>
          <Button leftIcon={<Printer />} onClick={() => window.print()}>Download PDF</Button>
        </>
      }
    >
      <article className="print-area flex flex-col gap-5 text-[13px] text-[#111827]">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E7EB] pb-4">
          <div>
            <p className="m-0 text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">Seller</p>
            <p className="m-0 text-[15px] font-bold">{order.seller.legalName}</p>
            <p className="m-0 text-[#374151]">{order.seller.address}</p>
            <p className="m-0 text-[#374151]">State: {order.seller.state}</p>
            <p className="m-0 font-mono text-[#374151]">GSTIN: {order.seller.gstin}</p>
          </div>
          <div className="text-right">
            <p className="m-0 text-lg font-bold">TAX INVOICE</p>
            <p className="m-0">Invoice no. <span className="font-mono font-semibold">{order.invoiceNo}</span></p>
            <p className="m-0">Date: {fmtDate(order.invoiceDate)}</p>
            <p className="m-0">Order: <span className="font-mono">{order.id}</span></p>
            <p className="m-0 text-[#374151]">GST exclusive pricing</p>
          </div>
        </header>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <p className="m-0 text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">Bill to</p>
            <p className="m-0 font-semibold">{order.billing.name}</p>
            <p className="m-0 text-[#374151]">{order.billing.address}</p>
            <p className="m-0 text-[#374151]">{order.billing.email}</p>
            {order.billing.gstin && <p className="m-0 font-mono text-[#374151]">GSTIN: {order.billing.gstin}</p>}
          </div>
          <div className="sm:text-right">
            <p className="m-0 text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">Place of supply</p>
            <p className="m-0 font-semibold">{order.billing.state}</p>
            <p className="m-0 text-[#374151]">{intra ? 'Intra-state: CGST + SGST' : 'Inter-state: IGST'}</p>
            <p className="m-0 text-[#374151]">Payment: {order.gateway} · <span className="font-mono">{order.gatewayRef}</span></p>
          </div>
        </section>

        <table className="w-full border-collapse text-[12px]">
          <thead>
            <tr className="border-y border-[#E5E7EB] bg-[#F9FAFB] text-left text-[11px] uppercase tracking-wide text-[#4B5563]">
              <th className="px-2 py-2">#</th><th className="px-2 py-2">Course</th><th className="px-2 py-2">SAC</th>
              <th className="px-2 py-2 text-right">Price</th><th className="px-2 py-2 text-right">Discounts</th><th className="px-2 py-2 text-right">Taxable</th>
              {intra ? <><th className="px-2 py-2 text-right">CGST</th><th className="px-2 py-2 text-right">SGST</th></> : <th className="px-2 py-2 text-right">IGST</th>}
              <th className="px-2 py-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {order.lines.map((l, i) => (
              <tr key={l.courseId} className="border-b border-[#F3F4F6]">
                <td className="px-2 py-2">{i + 1}</td>
                <td className="px-2 py-2"><span className="font-semibold">{l.title}</span>{l.couponCode && <span className="block text-[#4B5563]">Coupon {l.couponCode}</span>}</td>
                <td className="px-2 py-2 font-mono">{order.seller.sac}</td>
                <td className="px-2 py-2 text-right tabular-nums">{inr(l.originalPrice)}</td>
                <td className="px-2 py-2 text-right tabular-nums">−{inr(l.courseDiscount + l.couponShare)}</td>
                <td className="px-2 py-2 text-right tabular-nums">{inr(l.taxable)}</td>
                {intra ? <><td className="px-2 py-2 text-right tabular-nums">{inr(l.gst / 2)}</td><td className="px-2 py-2 text-right tabular-nums">{inr(l.gst / 2)}</td></>
                  : <td className="px-2 py-2 text-right tabular-nums">{inr(l.gst)}</td>}
                <td className="px-2 py-2 text-right font-semibold tabular-nums">{inr(l.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="m-0 ml-auto grid w-full max-w-xs grid-cols-2 gap-y-1.5">
          <dt className="text-[#4B5563]">Taxable value</dt><dd className="m-0 text-right tabular-nums">{inr(order.taxable)}</dd>
          {intra ? <>
            <dt className="text-[#4B5563]">CGST ({order.gstRate / 2}%)</dt><dd className="m-0 text-right tabular-nums">{inr(order.cgst)}</dd>
            <dt className="text-[#4B5563]">SGST ({order.gstRate / 2}%)</dt><dd className="m-0 text-right tabular-nums">{inr(order.sgst)}</dd>
          </> : <><dt className="text-[#4B5563]">IGST ({order.gstRate}%)</dt><dd className="m-0 text-right tabular-nums">{inr(order.igst)}</dd></>}
          <dt className="border-t border-[#E5E7EB] pt-1.5 font-bold">Total paid</dt><dd className="m-0 border-t border-[#E5E7EB] pt-1.5 text-right font-bold tabular-nums">{inr(order.total)}</dd>
        </dl>
        <p className="m-0 text-[11px] text-[#6B7280]">This is a computer-generated invoice. Tax rate and treatment shown are illustrative until confirmed by finance.</p>
      </article>
    </Modal>
  );
}
