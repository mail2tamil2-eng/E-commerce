import type { ReactNode } from 'react';
import { cn } from '../ui/utils';

export type PillTone = 'success' | 'warning' | 'danger' | 'neutral' | 'info' | 'brand';

const tones: Record<PillTone, { cls: string; dot: string }> = {
  success: { cls: 'bg-green-50 text-green-800 border-green-200', dot: 'bg-green-600' },
  warning: { cls: 'bg-amber-50 text-amber-800 border-amber-200', dot: 'bg-amber-500' },
  danger: { cls: 'bg-red-50 text-red-700 border-red-200', dot: 'bg-red-600' },
  neutral: { cls: 'bg-gray-100 text-gray-700 border-gray-200', dot: 'bg-gray-500' },
  info: { cls: 'bg-[#EEF4FB] text-[#154880] border-[#ADC8E8]', dot: 'bg-[#154880]' },
  brand: { cls: 'bg-[#FEF3E9] text-[#9A3412] border-[#FBC795]', dot: 'bg-primary-gradient' },
};

/** Status label with a dot. The text always carries the meaning (never colour alone). */
export function StatusPill({ tone, children, className }: { tone: PillTone; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-semibold', tones[tone].cls, className)}>
      <span aria-hidden className={cn('size-1.5 rounded-full', tones[tone].dot)} />
      {children}
    </span>
  );
}

export const PAYMENT_PILL = {
  success: { tone: 'success', label: 'Paid' },
  pending: { tone: 'warning', label: 'Pending' },
  failed: { tone: 'danger', label: 'Failed' },
  cancelled: { tone: 'neutral', label: 'Cancelled' },
} as const;

export const ENROLMENT_PILL = {
  enrolled: { tone: 'success', label: 'Enrolled' },
  failed: { tone: 'danger', label: 'Enrolment failed' },
  'not-started': { tone: 'neutral', label: 'Not enrolled' },
} as const;

export const COUPON_PILL = {
  active: { tone: 'success', label: 'Active' },
  inactive: { tone: 'neutral', label: 'Inactive' },
  expired: { tone: 'danger', label: 'Expired' },
  exhausted: { tone: 'warning', label: 'Exhausted' },
} as const;
