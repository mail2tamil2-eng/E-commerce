import { useMemo, useState } from 'react';
import { Download, Eye, IndianRupee, Pencil, Plus, Power, Tag, Trash2, TrendingDown, Wallet } from 'lucide-react';
import {
  Button, ConfirmDialog, DataTable, DropdownMenu, EmptyState, IconButton, Modal, PageHeader, Pagination, SearchBar, StatWidget, notify, type Column,
} from '../../components/saas';
import { FilterBar, FilterDate, FilterSelect } from '../../components/shared/FilterBar';
import { CourseThumb } from '../../components/shared/CourseThumb';
import { StatusPill } from '../../components/shared/StatusPill';
import { exportCsv, fmtDate } from '../../components/shared/format';
import { couponStatus, courseDiscount, discountLabel, inr, sellingPrice } from '../../domain/calc';
import { CATEGORIES } from '../../domain/seed';
import { useStore } from '../../domain/store';
import type { CoursePricing } from '../../domain/types';
import { PricingFormModal } from './PricingFormModal';

const PAGE = 8;

export function CoursePricingPage() {
  const store = useStore();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [disc, setDisc] = useState('');
  const [since, setSince] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<CoursePricing | null | undefined>(undefined); // undefined = closed, null = new
  const [viewing, setViewing] = useState<CoursePricing | null>(null);
  const [removing, setRemoving] = useState<CoursePricing | null>(null);

  const mappedCoupons = (courseId: string) => store.coupons.filter((c) => c.courseIds.includes(courseId));

  const rows = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return store.pricing
      .map((p) => ({ p, c: store.course(p.courseId)! }))
      .filter(({ p, c }) =>
        c && (!ql || c.title.toLowerCase().includes(ql)) && (!cat || c.category === cat) && (!type || p.priceType === type) &&
        (!status || p.status === status) && (!disc || (p.priceType === 'paid' && p.discountType === disc)) && (!since || p.updatedAt.slice(0, 10) >= since))
      .sort((a, b) => b.p.updatedAt.localeCompare(a.p.updatedAt));
  }, [store, q, cat, type, status, disc, since]);

  const paid = store.pricing.filter((p) => p.priceType === 'paid');
  const active = store.pricing.filter((p) => p.status === 'active');
  const avgSaving = paid.length ? Math.round(paid.reduce((a, p) => a + courseDiscount(p), 0) / paid.length) : 0;
  const reset = (fn: (v: string) => void) => (v: string) => { fn(v); setPage(1); };

  const columns: Column<(typeof rows)[number]>[] = [
    {
      key: 'course', header: 'Course', cell: ({ c }) => (
        <div className="flex items-center gap-3">
          <CourseThumb title={c.title} hue={c.hue} className="size-10 text-[13px]" />
          <span className="font-semibold text-[#111827]">{c.title}</span>
        </div>
      ),
    },
    { key: 'category', header: 'Category', cell: ({ c }) => c.category },
    { key: 'type', header: 'Price type', cell: ({ p }) => (p.priceType === 'free' ? <StatusPill tone="info">Free</StatusPill> : <StatusPill tone="brand">Paid</StatusPill>) },
    { key: 'orig', header: 'Original', align: 'right', cell: ({ p }) => (p.priceType === 'free' ? '—' : inr(p.originalPrice)) },
    { key: 'disc', header: 'Discount', cell: ({ p }) => discountLabel(p) },
    { key: 'final', header: 'Final price', align: 'right', cell: ({ p }) => <span className="font-bold text-[#111827]">{p.priceType === 'free' ? 'Free' : inr(sellingPrice(p))}</span> },
    { key: 'coupons', header: 'Coupons', align: 'center', cell: ({ p }) => mappedCoupons(p.courseId).length },
    { key: 'status', header: 'Status', cell: ({ p }) => (p.status === 'active' ? <StatusPill tone="success">Active</StatusPill> : <StatusPill tone="neutral">Inactive</StatusPill>) },
    { key: 'updated', header: 'Updated on', cell: ({ p }) => fmtDate(p.updatedAt) },
    {
      key: 'actions', header: 'Actions', align: 'right', cell: ({ p, c }) => (
        <div className="flex items-center justify-end gap-1">
          <IconButton variant="table" label={`View ${c.title}`} icon={<Eye />} onClick={() => setViewing(p)} />
          <IconButton variant="table" tone="primary" label={`Edit ${c.title}`} icon={<Pencil />} onClick={() => setEditing(p)} />
          <DropdownMenu
            trigger={<IconButton variant="table" label={`More actions for ${c.title}`} icon={<span aria-hidden className="text-base leading-none">⋯</span>} />}
            items={[
              {
                label: p.status === 'active' ? 'Deactivate (hide from catalogue)' : 'Activate (show in catalogue)', icon: <Power />,
                onSelect: () => {
                  store.setPricingStatus(p.id, p.status === 'active' ? 'inactive' : 'active');
                  notify.success(p.status === 'active' ? `${c.title} hidden from the catalogue` : `${c.title} is live in the catalogue`);
                },
              },
              { type: 'separator' },
              { label: 'Remove pricing', icon: <Trash2 />, destructive: true, onSelect: () => setRemoving(p) },
            ]}
          />
        </div>
      ),
    },
  ];

  const onExport = () =>
    exportCsv('course-pricing.csv',
      ['Course', 'Category', 'Price Type', 'Original Price', 'Discount Type', 'Discount Value', 'Final Price', 'Mapped Coupons', 'Status', 'Updated On'],
      rows.map(({ p, c }) => [c.title, c.category, p.priceType, p.originalPrice, p.discountType, p.discountValue, sellingPrice(p), mappedCoupons(p.courseId).length, p.status, fmtDate(p.updatedAt)]));

  const viewCourse = viewing ? store.course(viewing.courseId) : undefined;
  const removeBlocked = removing ? store.coursePurchased(removing.courseId) : false;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Course Pricing"
        breadcrumbs={[{ label: 'E-Commerce' }, { label: 'Course Pricing' }]}
        actions={
          <>
            <Button variant="secondary" leftIcon={<Download />} onClick={onExport}>Export CSV</Button>
            <Button leftIcon={<Plus />} onClick={() => setEditing(null)}>Add Course Pricing</Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatWidget label="Priced courses" value={store.pricing.length} icon={Tag} tone="orange" />
        <StatWidget label="Live in catalogue" value={active.length} icon={Eye} tone="green" hint={`${store.pricing.length - active.length} inactive`} />
        <StatWidget label="Paid courses" value={paid.length} icon={Wallet} tone="amber" hint={`${store.pricing.length - paid.length} free`} />
        <StatWidget label="Avg. course discount" value={inr(avgSaving)} icon={TrendingDown} tone="violet" />
      </div>

      <DataTable
        caption="Course pricing records"
        columns={columns}
        rows={rows.slice((page - 1) * PAGE, page * PAGE)}
        rowKey={({ p }) => p.id}
        density="compact"
        filters={
          <FilterBar>
            <div className="w-[240px]"><SearchBar label="Search course" placeholder="Search course…" value={q} onChange={reset(setQ)} /></div>
            <FilterSelect label="Category" value={cat} onChange={reset(setCat)} options={CATEGORIES.map((c) => ({ value: c, label: c }))} />
            <FilterSelect label="Price type" value={type} onChange={reset(setType)} options={[{ value: 'paid', label: 'Paid' }, { value: 'free', label: 'Free' }]} />
            <FilterSelect label="Status" value={status} onChange={reset(setStatus)} options={[{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }]} />
            <FilterSelect label="Discount type" value={disc} onChange={reset(setDisc)} options={[{ value: 'none', label: 'No discount' }, { value: 'flat', label: 'Flat amount' }, { value: 'percentage', label: 'Percentage' }]} />
            <FilterDate label="Updated since" value={since} onChange={reset(setSince)} />
          </FilterBar>
        }
        empty={<EmptyState icon={IndianRupee} title="No course pricing found" description="Try a different search or filter, or add pricing for a course." />}
        footer={<Pagination page={page} pageSize={PAGE} total={rows.length} onPageChange={setPage} itemLabel="courses" />}
      />

      {editing !== undefined && <PricingFormModal record={editing} onClose={() => setEditing(undefined)} />}

      <Modal
        open={!!viewing}
        onOpenChange={(o) => !o && setViewing(null)}
        title={viewCourse?.title ?? ''}
        description={viewCourse ? `${viewCourse.category} · last updated ${fmtDate(viewing?.updatedAt)}` : undefined}
        footer={<Button variant="secondary" onClick={() => setViewing(null)}>Close</Button>}
      >
        {viewing && (
          <dl className="m-0 grid grid-cols-2 gap-x-6 gap-y-3 text-[13px]">
            <dt className="text-[#6B7280]">Price type</dt><dd className="m-0 font-semibold capitalize">{viewing.priceType}</dd>
            <dt className="text-[#6B7280]">Original price</dt><dd className="m-0 font-semibold">{viewing.priceType === 'free' ? '—' : inr(viewing.originalPrice)}</dd>
            <dt className="text-[#6B7280]">Course discount</dt><dd className="m-0 font-semibold">{discountLabel(viewing)}{courseDiscount(viewing) > 0 && ` (−${inr(courseDiscount(viewing))})`}</dd>
            <dt className="text-[#6B7280]">Final selling price</dt><dd className="m-0 font-bold text-[#111827]">{viewing.priceType === 'free' ? 'Free' : inr(sellingPrice(viewing))}</dd>
            <dt className="text-[#6B7280]">Status</dt><dd className="m-0">{viewing.status === 'active' ? 'Active — shown in catalogue' : 'Inactive — hidden from catalogue'}</dd>
            <dt className="text-[#6B7280]">Mapped coupons</dt>
            <dd className="m-0 flex flex-wrap gap-1.5">
              {mappedCoupons(viewing.courseId).length === 0 ? 'None' : mappedCoupons(viewing.courseId).map((c) => (
                <span key={c.id} className="rounded-md bg-[#F3F4F6] px-2 py-0.5 font-mono text-[12px] font-semibold text-[#374151]">{c.code}<span className="font-sans font-normal text-[#6B7280]"> · {couponStatus(c)}</span></span>
              ))}
            </dd>
          </dl>
        )}
      </Modal>

      <ConfirmDialog
        open={!!removing}
        onOpenChange={(o) => !o && setRemoving(null)}
        tone={removeBlocked ? 'warning' : 'danger'}
        title={removeBlocked ? 'This pricing can’t be removed' : 'Remove course pricing?'}
        description={removeBlocked
          ? 'This course has already been purchased, so its pricing cannot be removed. Deactivate it to hide it from the catalogue.'
          : 'This course has never been purchased. It is removed from the storefront; the LMS course itself is kept.'}
        confirmLabel={removeBlocked ? (removing?.status === 'active' ? 'Deactivate instead' : 'OK') : 'Remove pricing'}
        onConfirm={() => {
          if (removing) {
            if (removeBlocked) {
              if (removing.status === 'active') { store.setPricingStatus(removing.id, 'inactive'); notify.success('Course hidden from the catalogue'); }
            } else {
              const r = store.removePricing(removing.id);
              if (r.ok) notify.success('Course pricing removed'); else notify.error(r.message);
            }
          }
          setRemoving(null);
        }}
      />
    </div>
  );
}
