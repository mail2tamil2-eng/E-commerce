import { useMemo, useState } from 'react';
import { BadgePercent, CircleCheck, Download, Eye, Pencil, Plus, Power, Ticket, Trash2, TriangleAlert } from 'lucide-react';
import {
  Button, ConfirmDialog, DataTable, DropdownMenu, EmptyState, IconButton, Modal, PageHeader, Pagination, SearchBar, StatWidget, notify, type Column,
} from '../../components/saas';
import { FilterBar, FilterDate, FilterSelect } from '../../components/shared/FilterBar';
import { COUPON_PILL, StatusPill } from '../../components/shared/StatusPill';
import { exportCsv, fmtDate } from '../../components/shared/format';
import { couponStatus, couponValueLabel, inr } from '../../domain/calc';
import { useStore } from '../../domain/store';
import type { Coupon } from '../../domain/types';
import { CouponFormModal } from './CouponFormModal';

const PAGE = 8;

export function CouponManagementPage() {
  const store = useStore();
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [hasLimit, setHasLimit] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Coupon | null | undefined>(undefined);
  const [viewing, setViewing] = useState<Coupon | null>(null);
  const [deleting, setDeleting] = useState<Coupon | null>(null);

  const rows = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return store.coupons.filter((c) =>
      (!ql || c.code.toLowerCase().includes(ql) || c.description.toLowerCase().includes(ql)) &&
      (!type || c.discountType === type) && (!status || couponStatus(c) === status) &&
      (!from || (c.expiry && c.expiry >= from)) && (!to || (c.expiry && c.expiry <= to)) &&
      (!hasLimit || (hasLimit === 'yes' ? c.usageLimit !== undefined : c.usageLimit === undefined)));
  }, [store.coupons, q, type, status, from, to, hasLimit]);

  const counts = store.coupons.reduce<Record<string, number>>((a, c) => ({ ...a, [couponStatus(c)]: (a[couponStatus(c)] ?? 0) + 1 }), {});
  const reset = (fn: (v: string) => void) => (v: string) => { fn(v); setPage(1); };
  const courseNames = (c: Coupon) => c.courseIds.map((id) => store.course(id)?.title ?? id);

  const columns: Column<Coupon>[] = [
    { key: 'code', header: 'Code', cell: (c) => <span className="rounded-md bg-[#FEF3E9] px-2 py-1 font-mono text-[12px] font-bold tracking-wide text-[#9A3412]">{c.code}</span> },
    { key: 'desc', header: 'Description', cell: (c) => <span className="line-clamp-2 max-w-[220px]">{c.description || '—'}</span> },
    { key: 'value', header: 'Discount', cell: (c) => <span className="font-semibold text-[#111827]">{c.discountType === 'flat' ? inr(c.discountValue) : `${c.discountValue}%`}</span> },
    { key: 'cap', header: 'Cap', cell: (c) => (c.maxCap ? inr(c.maxCap) : '—') },
    {
      key: 'mapped', header: 'Mapped courses', cell: (c) => (
        <span title={courseNames(c).join(', ')} className="text-[13px]">
          {c.courseIds.length} course{c.courseIds.length === 1 ? '' : 's'}
        </span>
      ),
    },
    { key: 'usage', header: 'Redeemed / limit', cell: (c) => `${c.redeemed} / ${c.usageLimit ?? '∞'}` },
    { key: 'expiry', header: 'Expiry', cell: (c) => fmtDate(c.expiry) },
    { key: 'status', header: 'Status', cell: (c) => { const s = COUPON_PILL[couponStatus(c)]; return <StatusPill tone={s.tone}>{s.label}</StatusPill>; } },
    { key: 'created', header: 'Created on', cell: (c) => fmtDate(c.createdAt) },
    {
      key: 'actions', header: 'Actions', align: 'right', cell: (c) => (
        <div className="flex items-center justify-end gap-1">
          <IconButton variant="table" label={`View ${c.code}`} icon={<Eye />} onClick={() => setViewing(c)} />
          <IconButton variant="table" tone="primary" label={`Edit ${c.code}`} icon={<Pencil />} onClick={() => setEditing(c)} />
          <DropdownMenu
            trigger={<IconButton variant="table" label={`More actions for ${c.code}`} icon={<span aria-hidden className="text-base leading-none">⋯</span>} />}
            items={[
              {
                label: c.status === 'active' ? 'Deactivate' : 'Activate', icon: <Power />,
                onSelect: () => { store.setCouponStatus(c.id, c.status === 'active' ? 'inactive' : 'active'); notify.success(`${c.code} ${c.status === 'active' ? 'deactivated' : 'activated'}`); },
              },
              { type: 'separator' },
              { label: 'Delete', icon: <Trash2 />, destructive: true, onSelect: () => setDeleting(c) },
            ]}
          />
        </div>
      ),
    },
  ];

  const onExport = () => exportCsv('coupons.csv',
    ['Code', 'Description', 'Discount Type', 'Discount Value', 'Max Cap', 'Mapped Courses', 'Redeemed', 'Usage Limit', 'Expiry', 'Status', 'Created On'],
    rows.map((c) => [c.code, c.description, c.discountType, c.discountValue, c.maxCap ?? '', courseNames(c).join('; '), c.redeemed, c.usageLimit ?? 'Unlimited', c.expiry ?? '', couponStatus(c), c.createdAt]));

  const usedDelete = deleting ? store.couponUsedInOrder(deleting) : false;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Coupons"
        breadcrumbs={[{ label: 'E-Commerce' }, { label: 'Coupons' }]}
        actions={
          <>
            <Button variant="secondary" leftIcon={<Download />} onClick={onExport}>Export CSV</Button>
            <Button leftIcon={<Plus />} onClick={() => setEditing(null)}>Create Coupon</Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatWidget label="Total coupons" value={store.coupons.length} icon={Ticket} tone="orange" />
        <StatWidget label="Active" value={counts.active ?? 0} icon={CircleCheck} tone="green" />
        <StatWidget label="Expired or exhausted" value={(counts.expired ?? 0) + (counts.exhausted ?? 0)} icon={TriangleAlert} tone="amber" />
        <StatWidget label="Total redemptions" value={store.coupons.reduce((a, c) => a + c.redeemed, 0)} icon={BadgePercent} tone="violet" />
      </div>

      <DataTable
        caption="Coupons"
        columns={columns}
        rows={rows.slice((page - 1) * PAGE, page * PAGE)}
        rowKey={(c) => c.id}
        density="compact"
        filters={
          <FilterBar>
            <div className="w-[240px]"><SearchBar label="Search code or description" placeholder="Search code or description…" value={q} onChange={reset(setQ)} /></div>
            <FilterSelect label="Type" value={type} onChange={reset(setType)} options={[{ value: 'percentage', label: 'Percentage' }, { value: 'flat', label: 'Flat amount' }]} />
            <FilterSelect label="Status" value={status} onChange={reset(setStatus)} options={(['active', 'inactive', 'expired', 'exhausted'] as const).map((s) => ({ value: s, label: COUPON_PILL[s].label }))} />
            <FilterDate label="Expiry from" value={from} onChange={reset(setFrom)} />
            <FilterDate label="Expiry to" value={to} onChange={reset(setTo)} />
            <FilterSelect label="Usage limit" value={hasLimit} onChange={reset(setHasLimit)} options={[{ value: 'yes', label: 'Has limit' }, { value: 'no', label: 'Unlimited' }]} />
          </FilterBar>
        }
        empty={<EmptyState icon={Ticket} title="No coupons found" description="Try a different search or filter, or create a coupon." />}
        footer={<Pagination page={page} pageSize={PAGE} total={rows.length} onPageChange={setPage} itemLabel="coupons" />}
      />

      {editing !== undefined && <CouponFormModal record={editing} onClose={() => setEditing(undefined)} />}

      <Modal
        open={!!viewing}
        onOpenChange={(o) => !o && setViewing(null)}
        title={viewing?.code ?? ''}
        description={viewing?.description || undefined}
        footer={<Button variant="secondary" onClick={() => setViewing(null)}>Close</Button>}
      >
        {viewing && (
          <div className="flex flex-col gap-4 text-[13px]">
            <dl className="m-0 grid grid-cols-2 gap-x-6 gap-y-3">
              <dt className="text-[#6B7280]">Discount</dt><dd className="m-0 font-semibold">{couponValueLabel(viewing)}</dd>
              <dt className="text-[#6B7280]">Status</dt><dd className="m-0">{(() => { const s = COUPON_PILL[couponStatus(viewing)]; return <StatusPill tone={s.tone}>{s.label}</StatusPill>; })()}</dd>
              <dt className="text-[#6B7280]">Expiry</dt><dd className="m-0">{viewing.expiry ? `${fmtDate(viewing.expiry)}, end of day` : 'No expiry'}</dd>
              <dt className="text-[#6B7280]">Redeemed</dt><dd className="m-0">{viewing.redeemed} of {viewing.usageLimit ?? 'unlimited'}</dd>
            </dl>
            <div>
              <p className="m-0 mb-2 font-semibold text-[#374151]">Mapped courses ({viewing.courseIds.length})</p>
              <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
                {viewing.courseIds.map((id) => {
                  const p = store.pricingFor(id);
                  return (
                    <li key={id} className="flex items-center justify-between rounded-lg bg-[#F9FAFB] px-3 py-2">
                      <span>{store.course(id)?.title}</span>
                      <span className="text-[#6B7280]">{!p ? 'No pricing' : p.status === 'inactive' ? 'Pricing inactive' : 'In catalogue'}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        tone={usedDelete ? 'warning' : 'danger'}
        title={usedDelete ? 'This coupon can’t be deleted' : `Delete ${deleting?.code}?`}
        description={usedDelete ? 'This coupon has been used in an order. Deactivate it instead.' : 'This coupon has never been used in an order, so it can be deleted permanently.'}
        confirmLabel={usedDelete ? 'Deactivate instead' : 'Delete coupon'}
        onConfirm={() => {
          if (!deleting) return;
          if (usedDelete) { store.setCouponStatus(deleting.id, 'inactive'); notify.success(`${deleting.code} deactivated`); }
          else { const r = store.deleteCoupon(deleting.id); if (r.ok) notify.success(`${deleting.code} deleted`); else notify.error(r.message); }
          setDeleting(null);
        }}
      />
    </div>
  );
}
