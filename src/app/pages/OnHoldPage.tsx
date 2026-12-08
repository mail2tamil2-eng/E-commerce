import { useParams } from 'react-router';
import { PauseCircle } from 'lucide-react';
import { PageHeader } from '../components/saas';

interface HoldInfo {
  title: string;
  frd: string;
  scope: string[];
  questions: string[];
}

const HOLDS: Record<string, HoldInfo> = {
  bundles: {
    title: 'Bundles',
    frd: 'FRD §6 Bundle Creation and Management, bundle rows in §7 cart',
    scope: [
      'Create/edit a bundle: name, description, at least two courses, original value, selling price, savings, status',
      'Bundle list with filters, activate/deactivate, remove unused bundle, export CSV',
      'Bundle cards in the catalogue and bundle rows in the cart',
      'Block buying a course both alone and inside a bundle',
    ],
    questions: [
      'Can coupons be mapped to bundles? The §7.1 example says SAVE10 applies to everything “except bundle”, but the §6 filter for “mapped course/bundle” was removed.',
      'The new allocation formula multiplies Course Share (a %) by the selling price. Should it be divided by 100? (37.5 × 6,000 = 225,000.)',
      'Is the bundle selling price allowed to be above the original value? The FRD marks the cap as “proposed”.',
    ],
  },
  refunds: {
    title: 'Refunds',
    frd: 'FRD §10 Refund Configuration and Management, refund notifications in §11',
    scope: [
      'Tenant refund policy: request window, Before Course Start or progress ranges, refund %, bundle refund toggle, automatic or manual approval',
      'Admin refund list and review: approve, reject with reason, retry failed refund, export',
      'Refund calculation with coupon allocation and GST, credit notes, access revoked after the gateway confirms',
    ],
    questions: [
      'Learner flow step 6 says every request goes to the admin, but Automatic mode skips the admin. Which one wins?',
      'Should progress ranges be inclusive at both ends (for example 0–25 and 25–50 overlap at 25)?',
      'What is the confirmed GST/credit-note treatment for partial refunds?',
    ],
  },
  'my-refunds': {
    title: 'My Refunds',
    frd: 'FRD §10.2 Learner My Orders → Request Refund',
    scope: ['Request Refund on eligible orders and courses', 'My Refunds list with status and admin response'],
    questions: ['Depends on the Refunds decisions above.'],
  },
  homepage: {
    title: 'Pre-login Homepage',
    frd: 'FRD §13 Pre-Login Storefront and Configuration, storefront parts of §7',
    scope: [
      'Public tenant-branded homepage: header, hero, search, course cards, categories, metrics, testimonials, footer, promotions, cookie consent',
      'Admin Pre-Login Page Configuration (about 45 fields), draft/preview/publish, version list, export',
      'Registration and login on the storefront using existing LMS authentication',
    ],
    questions: [
      'Is the logged-in course catalogue also on hold, or only the public homepage? This build has a simple logged-in course list so the cart can be tested.',
      'Which social login providers and languages are in scope for the first release?',
    ],
  },
};

export function OnHoldPage() {
  const { feature = '' } = useParams();
  const info = HOLDS[feature];
  if (!info) return null;
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeader title={info.title} badge={<span className="rounded-full border border-[#D1D5DB] bg-[#F3F4F6] px-2.5 py-0.5 text-[12px] font-semibold text-[#374151]">On hold</span>} breadcrumbs={[{ label: 'Awaiting PM confirmation' }, { label: info.title }]} />
      <div className="flex items-start gap-3 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <PauseCircle aria-hidden className="mt-0.5 size-6 shrink-0 text-[#C2410C]" />
        <div>
          <p className="m-0 text-[15px] font-bold text-[#111827]">Not built yet: waiting for PM confirmation</p>
          <p className="m-0 mt-1 text-[13px] text-[#4B5563]">{info.frd}</p>
        </div>
      </div>
      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <h2 className="m-0 mb-3 text-base font-bold">What the FRD covers</h2>
        <ul className="m-0 flex list-disc flex-col gap-1.5 pl-5 text-[13px] text-[#374151]">{info.scope.map((s) => <li key={s}>{s}</li>)}</ul>
      </section>
      <section className="rounded-2xl border border-[#FBC795] bg-[#FEF3E9] p-6">
        <h2 className="m-0 mb-3 text-base font-bold text-[#9A3412]">Questions to confirm</h2>
        <ol className="m-0 flex list-decimal flex-col gap-2 pl-5 text-[13px] text-[#374151]">{info.questions.map((q) => <li key={q}>{q}</li>)}</ol>
      </section>
    </div>
  );
}
