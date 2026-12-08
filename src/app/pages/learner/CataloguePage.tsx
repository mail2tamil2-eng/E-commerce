import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { BadgePercent, BookOpen, Check, Clock, ShoppingCart, Star, Store, Users } from 'lucide-react';
import { Button, EmptyState, PageHeader, SearchBar, notify } from '../../components/saas';
import { CourseThumb } from '../../components/shared/CourseThumb';
import { FilterSelect } from '../../components/shared/FilterBar';
import { HoldNote } from '../../components/shared/HoldNote';
import { StatusPill } from '../../components/shared/StatusPill';
import { discountLabel, inr, sellingPrice } from '../../domain/calc';
import { CATEGORIES } from '../../domain/seed';
import { useStore } from '../../domain/store';

/**
 * Logged-in course list so learners can add courses to the cart.
 * The full branded homepage (FRD §13) and bundle cards are on hold.
 */
export function CataloguePage() {
  const store = useStore();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');

  const items = useMemo(() => store.pricing
    .filter((p) => p.status === 'active')
    .map((p) => ({ p, c: store.course(p.courseId)! }))
    .filter(({ c }) => c && (!cat || c.category === cat) && c.title.toLowerCase().includes(q.trim().toLowerCase())),
  [store, q, cat]);

  if (!store.tenant.ecommerceEnabled) {
    return <EmptyState icon={Store} title="E-Commerce is not enabled for this tenant." description="Your assigned courses are still available under My Learning." />;
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Browse Courses" breadcrumbs={[{ label: 'Learning' }, { label: 'Browse Courses' }]} />
      <HoldNote>The public homepage and bundle cards are waiting for PM confirmation. This is a simple course list for testing the cart.</HoldNote>

      <div className="flex flex-wrap items-end gap-3">
        <div className="w-[300px]"><SearchBar label="Search courses" placeholder="Search courses…" value={q} onChange={setQ} /></div>
        <FilterSelect label="Category" value={cat} onChange={setCat} options={CATEGORIES.map((c) => ({ value: c, label: c }))} />
      </div>

      {items.length === 0 ? (
        <EmptyState icon={BookOpen} title="No courses found" description="Try a different search or category." />
      ) : (
        <ul className="m-0 grid list-none grid-cols-1 gap-5 p-0 sm:grid-cols-2 xl:grid-cols-3">
          {items.map(({ p, c }) => {
            const inCart = store.cart.items.some((i) => i.courseId === c.id);
            const enrolled = store.enrolments.includes(c.id);
            const coupons = store.couponsForCourse(c.id);
            const free = p.priceType === 'free';
            return (
              <li key={c.id} className="flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition-shadow hover:shadow-md">
                <CourseThumb title={c.title} hue={c.hue} className="h-32 w-full rounded-none text-3xl" />
                <div className="flex flex-1 flex-col gap-2.5 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold uppercase tracking-wide text-[#6B7280]">{c.category}</span>
                    {free ? <StatusPill tone="info">Free</StatusPill> : p.discountType !== 'none' && <StatusPill tone="brand">{discountLabel(p)} off</StatusPill>}
                  </div>
                  <h2 className="m-0 text-[15px] font-bold leading-snug text-[#111827]">{c.title}</h2>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#4B5563]">
                    <span className="inline-flex items-center gap-1"><Star aria-hidden className="size-3.5 fill-[#F48120] text-[#C2410C]" /><span className="font-semibold text-[#111827]">{c.rating}</span> ({c.ratingCount})</span>
                    <span className="inline-flex items-center gap-1"><Users aria-hidden className="size-3.5" />{c.learners.toLocaleString('en-IN')} learners</span>
                    <span className="inline-flex items-center gap-1"><Clock aria-hidden className="size-3.5" />{c.durationHrs}h · {c.lessons} lessons</span>
                  </div>
                  {coupons.length > 0 && !free && (
                    <p className="m-0 inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#15803D]">
                      <BadgePercent aria-hidden className="size-3.5" />{coupons.length} coupon{coupons.length > 1 ? 's' : ''} available
                    </p>
                  )}
                  <div className="mt-auto flex items-end justify-between gap-3 pt-2">
                    <div>
                      {free ? <span className="text-xl font-bold text-[#111827]">Free</span> : (
                        <>
                          <span className="text-xl font-bold text-[#111827]">{inr(sellingPrice(p))}</span>
                          {p.discountType !== 'none' && <span className="ml-2 text-[13px] text-[#6B7280] line-through">{inr(p.originalPrice)}</span>}
                          <span className="block text-[11px] text-[#6B7280]">+ GST</span>
                        </>
                      )}
                    </div>
                    {enrolled ? (
                      <Button variant="secondary" size="sm" leftIcon={<Check />} disabled>Enrolled</Button>
                    ) : free ? (
                      <Button size="sm" onClick={() => { store.enrolFree(c.id); notify.success(`You are enrolled in ${c.title}`); }}>Enrol for free</Button>
                    ) : inCart ? (
                      <Button variant="ai-outline" size="sm" leftIcon={<ShoppingCart />} onClick={() => navigate('/learn/cart')}>Go to cart</Button>
                    ) : (
                      <Button size="sm" leftIcon={<ShoppingCart />} onClick={() => { const r = store.addToCart(c.id); r.ok ? notify.success(`${c.title} added to cart`) : notify.error(r.message); }}>Add to cart</Button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
