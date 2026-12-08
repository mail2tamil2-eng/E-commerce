/**
 * E-Commerce module palette — AI Content Authoring design system, re-themed
 * with brand orange #F48120 as the primary colour.
 *
 * Contrast rules (WCAG 2.2 AA):
 * - #F48120 behind text → use dark text (#111827, 6.6:1). White on #F48120 is 2.6:1 (fails).
 * - Orange used as text, focus ring, toggle track or progress fill on white → #C2410C (5.2:1).
 */
export const SAAS = {
  primary: '#F48120', // brand primary — fills (primary buttons, active nav icon, highlights)
  primaryHover: '#E5700F',
  onPrimary: '#111827', // text on primary fills
  primaryStrong: '#C2410C', // orange text/links, focus rings, toggles (5.2:1 on white)
  primaryStrongHover: '#9A3412',
  primarySoft: '#FEF3E9',
  primaryOnSoft: '#9A3412', // text on primarySoft
  primaryBorder: '#FBC795',
  brandNavy: '#134780',
  brandOrange: '#F48120',
  text: '#111827',
  textBody: '#374151',
  textMuted: '#6B7280',
  border: '#E5E7EB',
  borderField: '#6B7280',
  borderInput: '#D1D5DB',
  surface: '#FFFFFF',
  page: '#F9FAFB',
  chip: '#F3F4F6',
  disabled: '#C4C4C4',
  danger: '#DC2626',
  success: '#15803D',
  warning: '#B45309',
} as const;
