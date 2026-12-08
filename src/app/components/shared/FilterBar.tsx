import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../ui/utils';

/** Toolbar row above a table: search + compact filter selects + right-side actions. */
export function FilterBar({ children, actions }: { children: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 border-b border-gray-100 px-6 py-4">
      <div className="flex flex-wrap items-end gap-2.5">{children}</div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export interface FilterSelectProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  className?: string;
}

/** Labelled native select (keyboard + screen reader friendly). '' = "All". */
export function FilterSelect({ label, value, onChange, options, className }: FilterSelectProps) {
  return (
    <label className={cn('flex flex-col gap-1', className)}>
      <span className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">{label}</span>
      <span className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            'h-9 min-w-[130px] cursor-pointer appearance-none rounded-lg border border-[#D1D5DB] bg-white pl-3 pr-8 text-[13px] text-[#111827] outline-none',
            value && 'border-[#C2410C] bg-[#FEF3E9] font-semibold',
          )}
        >
          <option value="">All</option>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <ChevronDown aria-hidden className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-[#6B7280]" />
      </span>
    </label>
  );
}

export function FilterDate({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">{label}</span>
      <input
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 rounded-lg border border-[#D1D5DB] bg-white px-2.5 text-[13px] text-[#111827] outline-none"
      />
    </label>
  );
}
