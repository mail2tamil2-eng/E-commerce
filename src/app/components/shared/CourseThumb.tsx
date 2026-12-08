import { cn } from '../ui/utils';

/** Placeholder thumbnail (gradient + initials) until LMS course images are wired in. */
export function CourseThumb({ title, hue, className }: { title: string; hue: number; className?: string }) {
  const initials = title.split(/\s+/).filter((w) => /^[A-Za-z]/.test(w)).slice(0, 2).map((w) => w[0]).join('');
  return (
    <div
      aria-hidden
      className={cn('flex shrink-0 items-center justify-center rounded-lg font-bold text-white', className)}
      style={{ background: `linear-gradient(135deg, hsl(${hue} 55% 38%), hsl(${(hue + 40) % 360} 60% 28%))` }}
    >
      {initials}
    </div>
  );
}
