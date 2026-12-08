import { useState } from 'react';
import { CreditCard, RotateCcw, Store } from 'lucide-react';
import { Button, Checkbox, ConfirmDialog, PageHeader, Toggle, notify } from '../../components/saas';
import { StatusPill } from '../../components/shared/StatusPill';
import { useStore } from '../../domain/store';

const ROLES = [
  { name: 'Tenant Admin', can: 'Course pricing, coupons, catalogue' },
  { name: 'Finance Admin', can: 'GST details, invoices, order reconciliation' },
];

/** FRD §2 — Site Admin enables E-Commerce per tenant and controls permitted admin roles. */
export function EcommerceSettingsPage() {
  const store = useStore();
  const [confirmOff, setConfirmOff] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const t = store.tenant;

  const setEnabled = (on: boolean) => {
    if (!on) { setConfirmOff(true); return; }
    store.saveTenant({ ...t, ecommerceEnabled: true });
    notify.success('E-Commerce enabled for this tenant');
  };
  const toggleRole = (name: string, on: boolean) =>
    store.saveTenant({ ...t, permittedRoles: on ? [...t.permittedRoles, name] : t.permittedRoles.filter((r) => r !== name) });

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeader title="E-Commerce Settings" breadcrumbs={[{ label: 'E-Commerce' }, { label: 'Settings' }]} />

      <section className="flex flex-col gap-4 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <h2 className="m-0 flex items-center gap-2 text-base font-bold"><Store aria-hidden className="size-5 text-[#C2410C]" />Tenant: {t.tenantName}</h2>
          {t.ecommerceEnabled ? <StatusPill tone="success">Enabled</StatusPill> : <StatusPill tone="neutral">Disabled</StatusPill>}
        </div>
        <Toggle checked={t.ecommerceEnabled} onChange={setEnabled} label="Enable E-Commerce for this tenant"
          description="When off: no priced storefront, cart or checkout. B2B enrolments and assignments are unchanged, and past orders stay visible." />
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <h2 className="m-0 text-base font-bold">Permitted admin roles</h2>
        <p className="m-0 text-[13px] text-[#4B5563]">Choose which tenant roles can manage E-Commerce.</p>
        {ROLES.map((r) => (
          <div key={r.name} className="flex items-center justify-between gap-4 rounded-lg bg-[#F9FAFB] px-4 py-3">
            <Checkbox label={r.name} checked={t.permittedRoles.includes(r.name)} onChange={(on) => toggleRole(r.name, on)} />
            <span className="text-[12px] text-[#4B5563]">{r.can}</span>
          </div>
        ))}
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <h2 className="m-0 flex items-center gap-2 text-base font-bold"><CreditCard aria-hidden className="size-5 text-[#C2410C]" />Payment gateways</h2>
        {['CC Avenue', 'PayU'].map((g) => (
          <div key={g} className="flex items-center justify-between rounded-lg bg-[#F9FAFB] px-4 py-3 text-[13px]">
            <span className="font-semibold">{g}</span><StatusPill tone="warning">Test mode</StatusPill>
          </div>
        ))}
        <p className="m-0 text-[12px] text-[#6B7280]">Gateway keys are set up by the backend team. Payments are confirmed only by server-side verification.</p>
      </section>

      <section className="flex items-center justify-between gap-4 rounded-2xl border border-dashed border-[#D1D5DB] bg-white p-6">
        <div>
          <h2 className="m-0 text-[14px] font-bold">Prototype demo data</h2>
          <p className="m-0 text-[13px] text-[#4B5563]">Data is stored in this browser only. Reset to the original sample data.</p>
        </div>
        <Button variant="secondary" leftIcon={<RotateCcw />} onClick={() => setConfirmReset(true)}>Reset demo data</Button>
      </section>

      <ConfirmDialog open={confirmOff} onOpenChange={setConfirmOff} tone="warning" title="Disable E-Commerce?"
        description="Learners will no longer see priced courses, the cart or checkout. Existing orders, invoices and purchased course access are kept."
        confirmLabel="Disable" onConfirm={() => { store.saveTenant({ ...t, ecommerceEnabled: false }); setConfirmOff(false); notify.info('E-Commerce disabled for this tenant'); }} />
      <ConfirmDialog open={confirmReset} onOpenChange={setConfirmReset} title="Reset demo data?" description="All changes made in this prototype (pricing, coupons, orders, cart) are replaced with the sample data."
        confirmLabel="Reset" onConfirm={() => { store.resetDemo(); setConfirmReset(false); notify.success('Demo data reset'); }} />
    </div>
  );
}
