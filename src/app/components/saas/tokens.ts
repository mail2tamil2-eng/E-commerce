/**
 * E-Commerce module palette — AI Content Authoring design system, re-themed
 * with the brand primary gradient #F16C35 → #F6A117 (CSS: var(--primary-gradient), class
 * .bg-primary-gradient / .btn-primary in styles/globals.css).
 *
 * Contrast rules (WCAG 2.2 AA):
 * - Text on the gradient → dark text (#111827, 5.6:1 on #F16C35). White on it is ~3:1 (fails).
 * - Orange used as text, focus ring, toggle track or progress fill on white → #C2410C (5.2:1).
 */
export const SAAS = {
  primary: '#F16C35', // solid fallback; fills use the gradient below
  primaryGradient: 'linear-gradient(285deg, #F16C35 1%, #F6A117 100%)',
  primaryGradientStart: '#F16C35',
  primaryGradientEnd: '#F6A117',
  primaryHover: '#E25A22',
  onPrimary: '#111827', // text on primary fills
  primaryStrong: '#C2410C', // orange text/links, focus rings, toggles (5.2:1 on white)
  primaryStrongHover: '#9A3412',
  primarySoft: '#FEF3E9',
  primaryOnSoft: '#9A3412', // text on primarySoft
  primaryBorder: '#FBC795',
  brandNavy: '#134780',
  brandOrange: '#F16C35',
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
