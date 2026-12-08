import { PauseCircle } from 'lucide-react';
import type { ReactNode } from 'react';

/** Inline note marking FRD scope that is waiting for PM confirmation. */
export function HoldNote({ children }: { children: ReactNode }) {
  return (
    <p className="m-0 flex items-start gap-2 rounded-lg border border-dashed border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2 text-[12px] text-[#4B5563]">
      <PauseCircle aria-hidden className="mt-px size-4 shrink-0 text-[#6B7280]" />
      <span><span className="font-semibold text-[#374151]">On hold · </span>{children}</span>
    </p>
  );
}
