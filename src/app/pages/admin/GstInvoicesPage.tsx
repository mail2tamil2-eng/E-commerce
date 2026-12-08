import { useMemo, useState } from 'react';
import { Download, Eye, Save } from 'lucide-react';
import {
  Button, DataTable, EmptyState, FormField, IconButton, PageHeader, SearchBar, SelectInput, Tabs, TextArea, TextInput, Toggle, notify, type Column,
} from '../../components/saas';
import { FilterBar, FilterDate, FilterSelect } from '../../components/shared/FilterBar';
import { HoldNote } from '../../components/shared/HoldNote';
import { ADMIN_ONLY } from '../../config';
import { InvoiceModal } from '../../components/shared/InvoiceModal';
import { StatusPill } from '../../components/shared/StatusPill';
import { exportCsv, fmtDate } from '../../components/shared/format';
import { GSTIN_RE, inr } from '../../domain/calc';
import { INDIAN_STATES } from '../../domain/seed';
import { useStore } from '../../domain/store';
import type { GstSettings, Order } from '../../domain/types';

const TAX_CATEGORIES = [
  { value: '18', label: 'GST 18% — online education services' },
  { value: '12', label: 'GST 12%' },
  { value: '5', label: 'GST 5%' },
  { value: '0', label: 'Exempt (0%)' },
];

function SettingsForm() {
  const store = useStore();
  const [g, setG] = useState<GstSettings>(store.gst);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = <K extends keyof GstSettings>(k: K) => (v: GstSettings[K]) => setG((x) => ({ ...x, [k]: v }));

  const save = () => {
    const e: Record<string, string> = {};
    if (g.enabled) {
      if (!g.legalName.trim()) e.legalName = 'Enter the seller’s legal name.';
      if (!GSTIN_RE.test(g.gstin)) e.gstin = 'Enter a valid 15-character GSTIN.';
      if (!g.address.trim()) e.address = 'Enter the registered address.';
      if (!g.state) e.state = 'Select the seller state.';
      if (!/^\d{6}$/.test(g.sac)) e.sac = 'Enter a 6-digit SAC code.';
    }
    if (!/^[A-Z0-9/-]{1,15}$/.test(g.invoicePrefix)) e.invoicePrefix = 'Use A–Z, 0–9, “/” or “-”, up to 15 characters.';
    setErrors(e);
    if (Object.keys(e).length) { notify.error('Complete seller tax details before enabling taxable checkout.'); return; }
    store.saveGst(g);
    notify.success('GST settings saved — they apply to future transactions only');
  };

  return (
    <div className="flex max-w-3xl flex-col gap-5 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
      <Toggle checked={g.enabled} onChange={set('enabled')} label="GST enabled" description="Calculate GST on checkout. Turn off only if the seller is exempt — not to hide tax." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="Seller legal name" required error={errors.legalName}>
          {({ id, describedBy, invalid }) => <TextInput id={id} aria-describedby={describedBy} invalid={invalid} value={g.legalName} onChange={(e) => set('legalName')(e.target.value)} />}
        </FormField>
        <FormField label="GSTIN" required error={errors.gstin} hint="15 characters, e.g. 33ABCDE1234F1Z5">
          {({ id, describedBy, invalid }) => <TextInput id={id} aria-describedby={describedBy} invalid={invalid} maxLength={15} className="font-mono uppercase" value={g.gstin} onChange={(e) => set('gstin')(e.target.value.toUpperCase())} />}
        </FormField>
        <FormField label="Registered address" required error={errors.address} className="sm:col-span-2">
          {({ id, describedBy, invalid }) => <TextArea id={id} rows={2} aria-describedby={describedBy} invalid={invalid} value={g.address} onChange={(e) => set('address')(e.target.value)} />}
        </FormField>
        <FormField label="Seller state" required error={errors.state} hint="Same state as the buyer → CGST + SGST, otherwise IGST.">
          {({ id, describedBy, invalid }) => <SelectInput id={id} aria-describedby={describedBy} invalid={invalid} value={g.state} onChange={(e) => set('state')(e.target.value)} options={[{ value: '', label: 'Select state' }, ...INDIAN_STATES]} />}
        </FormField>
        <FormField label="GST type">
          {({ id }) => <TextInput id={id} value="GST exclusive (fixed)" disabled />}
        </FormField>
        <FormField label="Tax rate" required hint="18% is illustrative until finance confirms.">
          {({ id, describedBy }) => <SelectInput id={id} aria-describedby={describedBy} value={String(g.rate)} onChange={(e) => set('rate')(Number(e.target.value))} options={TAX_CATEGORIES} />}
        </FormField>
        <FormField label="SAC code" required error={errors.sac}>
          {({ id, describedBy, invalid }) => <TextInput id={id} aria-describedby={describedBy} invalid={invalid} inputMode="numeric" maxLength={6} className="font-mono" value={g.sac} onChange={(e) => set('sac')(e.target.value.replace(/\D/g, ''))} />}
        </FormField>
        <FormField label="Invoice prefix" required error={errors.invoicePrefix} hint={`Next invoice: ${g.invoicePrefix}${String(g.nextInvoiceSeq).padStart(4, '0')}`}>
          {({ id, describedBy, invalid }) => <TextInput id={id} aria-describedby={describedBy} invalid={invalid} className="font-mono" value={g.invoicePrefix} onChange={(e) => set('invoicePrefix')(e.target.value.toUpperCase())} />}
        </FormField>
        <FormField label="Next sequence number" hint="Set by the system to prevent duplicate invoice numbers.">
          {({ id }) => <TextInput id={id} value={String(g.nextInvoiceSeq)} disabled />}
        </FormField>
      </div>
      <p className="m-0 rounded-lg bg-[#F9FAFB] px-3 py-2 text-[12px] text-[#4B5563]">Issued invoices and order tax snapshots never change. New settings apply to future transactions only.</p>
      <div className="flex justify-end gap-2.5">
        <Button variant="secondary" onClick={() => { setG(store.gst); setErrors({}); }}>Discard changes</Button>
        <Button leftIcon={<Save />} onClick={save}>Save settings</Button>
      </div>
    </div>
  );
}

function InvoiceList() {
  const store = useStore();
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [course, setCourse] = useState('');
  const [rate, setRate] = useState('');
  const [viewing, setViewing] = useState<Order | null>(null);

  const invoices = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return store.orders.filter((o) => o.invoiceNo &&
      (!ql || [o.invoiceNo, o.id, o.billing.name].some((v) => v!.toLowerCase().includes(ql))) &&
      (!from || (o.invoiceDate ?? '') >= from) && (!to || (o.invoiceDate ?? '') <= to) &&
      (!course || o.lines.some((l) => l.courseId === course)) && (!rate || String(o.gstRate) === rate))
      .sort((a, b) => (b.invoiceNo ?? '').localeCompare(a.invoiceNo ?? ''));
  }, [store.orders, q, from, to, course, rate]);

  const columns: Column<Order>[] = [
    { key: 'inv', header: 'Invoice ID', cell: (o) => <span className="font-mono font-semibold text-[#111827]">{o.invoiceNo}</span> },
    { key: 'order', header: 'Order ID', cell: (o) => <span className="font-mono">{o.id}</span> },
    { key: 'seller', header: 'Seller', cell: (o) => o.seller.legalName },
    { key: 'buyer', header: 'Buyer', cell: (o) => o.billing.name },
    { key: 'date', header: 'Date', cell: (o) => fmtDate(o.invoiceDate) },
    { key: 'taxable', header: 'Taxable', align: 'right', cell: (o) => <span className="tabular-nums">{inr(o.taxable)}</span> },
    { key: 'gst', header: 'GST', align: 'right', cell: (o) => <span className="tabular-nums">{inr(o.cgst + o.sgst + o.igst)}</span> },
    { key: 'total', header: 'Total', align: 'right', cell: (o) => <span className="font-semibold tabular-nums text-[#111827]">{inr(o.total)}</span> },
    { key: 'status', header: 'Status', cell: () => <StatusPill tone="success">Issued</StatusPill> },
    { key: 'actions', header: 'Actions', align: 'right', cell: (o) => <IconButton variant="table" label={`View invoice ${o.invoiceNo}`} icon={<Eye />} onClick={() => setViewing(o)} /> },
  ];

  const onExport = () => exportCsv('invoices.csv', ['Invoice ID', 'Order ID', 'Seller', 'Seller GSTIN', 'Buyer', 'Buyer State', 'Date', 'Taxable', 'CGST', 'SGST', 'IGST', 'Total'],
    invoices.map((o) => [o.invoiceNo!, o.id, o.seller.legalName, o.seller.gstin, o.billing.name, o.billing.state, o.invoiceDate ?? '', o.taxable, o.cgst, o.sgst, o.igst, o.total]));

  return (
    <div className="flex flex-col gap-4">
      <DataTable
        caption="Tax invoices"
        columns={columns}
        rows={invoices}
        rowKey={(o) => o.id}
        density="compact"
        filters={
          <FilterBar actions={<Button variant="secondary" size="sm" leftIcon={<Download />} onClick={onExport}>Export CSV</Button>}>
            <div className="w-[240px]"><SearchBar label="Search invoice, order or buyer" placeholder="Invoice, order or buyer…" value={q} onChange={setQ} /></div>
            <FilterDate label="From" value={from} onChange={setFrom} />
            <FilterDate label="To" value={to} onChange={setTo} />
            <FilterSelect label="Course" value={course} onChange={setCourse} options={store.pricing.map((p) => ({ value: p.courseId, label: store.course(p.courseId)?.title ?? p.courseId }))} />
            <FilterSelect label="GST rate" value={rate} onChange={setRate} options={TAX_CATEGORIES.map((t) => ({ value: t.value, label: `${t.value}%` }))} />
          </FilterBar>
        }
        empty={<EmptyState title="No invoices found" description="Invoices are issued automatically when a payment is confirmed." />}
      />
      {!ADMIN_ONLY && <HoldNote>Credit notes for refunds are waiting for PM confirmation (part of Refunds).</HoldNote>}
      {viewing && <InvoiceModal order={viewing} onClose={() => setViewing(null)} />}
    </div>
  );
}

/** FRD §9 GST configuration and tax invoices. */
export function GstInvoicesPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="GST & Invoices" breadcrumbs={[{ label: 'E-Commerce' }, { label: 'GST & Invoices' }]} />
      <Tabs
        items={[
          { value: 'settings', label: 'Seller & GST settings', content: <div className="pt-5"><SettingsForm /></div> },
          { value: 'invoices', label: 'Invoices', content: <div className="pt-5"><InvoiceList /></div> },
        ]}
        defaultValue="settings"
      />
    </div>
  );
}
