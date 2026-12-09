import { useState } from 'react';
import { CreditCard, RotateCcw } from 'lucide-react';
import { Button, ConfirmDialog, PageHeader, notify } from '../../components/saas';
import { StatusPill } from '../../components/shared/StatusPill';
import { useStore } from '../../domain/store';

/** E-Commerce settings: payment gateways and demo data. (Tenant enablement and permitted roles removed for the admin-only design.) */
export function EcommerceSettingsPage() {
  const store = useStore();
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeader title="E-Commerce Settings" breadcrumbs={[{ label: 'E-Commerce' }, { label: 'Settings' }]} />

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

      <ConfirmDialog open={confirmReset} onOpenChange={setConfirmReset} title="Reset demo data?" description="All changes made in this prototype (pricing, coupons, orders, cart) are replaced with the sample data."
        confirmLabel="Reset" onConfirm={() => { store.resetDemo(); setConfirmReset(false); notify.success('Demo data reset'); }} />
    </div>
  );
}
