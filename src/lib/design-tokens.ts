/**
 * Keshora Luxe — Reusable Design System Tokens
 *
 * Single source of truth for shared UI primitives across Storefront and Admin.
 * Maps directly to CSS custom properties in `src/app/globals.css`
 * and architecture specs in `design-system/keshora-luxe/MASTER.md`.
 */

/** Design style dials & brand positioning. */
export const DESIGN_META = {
  brand: "Keshora Luxe",
  style: "Rajwadi Heritage Editorial",
  dials: { variance: 6, motion: 5, density: 5 },
  adminDials: { variance: 3, motion: 3, density: 8 },
} as const;

/** Consistent keyboard focus indicator (WCAG 2.2 AA). */
export const FOCUS_RING =
  "focus-visible:outline-2 focus-visible:outline-gold-600 focus-visible:outline-offset-2";

/** Minimum 44x44px hit area for icon-only buttons and mobile controls. */
export const TOUCH_TARGET = "min-h-11 min-w-11";

/** Z-index layer scale matching `--z-*` CSS tokens. */
export const Z_INDEX = {
  sticky: "z-30",
  header: "z-40",
  drawer: "z-50",
  modal: "z-60",
  toast: "z-70",
  curtain: "z-100",
} as const;

/** Signature gradient utility tokens (defined via CSS vars in globals.css). */
export const GRADIENTS = {
  goldMetal: "bg-gold-metal text-maroon-900",
  royalMaroon: "bg-royal-maroon text-ivory",
  royalAura: "bg-royal-aura text-ivory",
  ivoryVeil: "bg-ivory-veil",
  goldHairline: "h-px bg-[image:var(--gradient-gold-hairline)]",
} as const;

/** Typography scale tokens enforcing 16px readable body copy & >=12px UI labels. */
export const TYPOGRAPHY = {
  displayHero: "font-heading text-[clamp(1.875rem,4vw,3.6rem)] leading-[1.1] font-semibold uppercase tracking-[0.14em]",
  sectionHeading: "font-heading text-2xl leading-tight font-semibold uppercase tracking-[0.14em] sm:text-4xl",
  cardTitle: "font-display text-lg leading-snug font-semibold sm:text-xl",
  eyebrow: "font-heading text-xs font-semibold uppercase tracking-[0.18em] text-gold-text",
  body: "font-sans text-base leading-relaxed text-ink max-w-[68ch]",
  caption: "text-xs leading-normal text-ink-soft",
  tabular: "tabular-nums",
} as const;

/** Spacing & responsive container rhythm tokens. */
export const LAYOUT = {
  container: "container-royal",
  sectionY: "py-14 sm:py-20 lg:py-24",
  sectionCompactY: "py-10 sm:py-14",
  gridGap: "gap-6 sm:gap-8",
  mainBottomOffset: "pb-20 lg:pb-0",
  adminContainer: "mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-8",
} as const;

/** Storefront Maharaja Rajshahi engraved plaque button tokens (`Button.tsx`). */
export const BUTTON_TOKENS = {
  base: `inline-flex cursor-pointer items-center justify-center gap-2 font-heading uppercase tracking-[0.14em] active:scale-[0.985] disabled:pointer-events-none disabled:opacity-50 whitespace-nowrap ${FOCUS_RING}`,
  variants: {
    gold: "btn-rajshahi btn-rajshahi--gold",
    maroon: "btn-rajshahi btn-rajshahi--maroon",
    outline: "btn-rajshahi btn-rajshahi--outline",
    "outline-light": "btn-rajshahi btn-rajshahi--outline-light",
    ghost: "text-maroon transition duration-200 underline-offset-4 hover:text-kumkum hover:underline",
  },
  sizes: {
    sm: "btn-rajshahi--sm min-h-11 px-5 text-xs sm:min-h-9",
    md: "min-h-11 px-7 text-xs",
    lg: "min-h-12 px-7 text-[13px] sm:px-9",
  },
} as const;

/** Admin Maharaja Rajshahi engraved plaque button tokens (`components/admin/ui.tsx`). */
export const ADMIN_BUTTON_TOKENS = {
  base: `inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-none px-4 font-heading text-xs uppercase tracking-[0.13em] active:scale-[0.985] transition duration-150 disabled:pointer-events-none disabled:opacity-50 sm:min-h-9 ${FOCUS_RING}`,
  variants: {
    primary: "btn-rajshahi btn-rajshahi--maroon",
    gold: "btn-rajshahi btn-rajshahi--gold",
    outline: "btn-rajshahi btn-rajshahi--outline",
    danger: "border border-kumkum/45 bg-[#fffdf8] text-kumkum font-semibold hover:bg-kumkum hover:text-ivory hover:border-kumkum",
    ghost: "text-maroon hover:bg-sandal/60",
  },
} as const;

/** Navigation chrome & bottom bar tokens. */
export const NAV_TOKENS = {
  stickyHeader:
    "sticky top-0 z-40 border-b border-line bg-ivory/95 backdrop-blur supports-[backdrop-filter]:bg-ivory/85",
  desktopLink:
    `tracking-royal flex h-12 items-center gap-1 font-heading text-xs font-medium uppercase text-maroon transition duration-150 hover:text-kumkum ${FOCUS_RING}`,
  subLink: `inline-block py-1.5 text-sm text-ink-soft transition-[color,transform] duration-150 ease-[var(--ease-royal)] hover:translate-x-1 hover:text-maroon ${FOCUS_RING}`,
  bottomBar:
    "fixed inset-x-0 bottom-0 z-40 border-t border-gold/30 bg-maroon pb-[env(safe-area-inset-bottom)] lg:hidden",
  bottomItem:
    `relative flex h-14 flex-col items-center justify-center gap-0.5 px-1 transition duration-150 ${FOCUS_RING}`,
} as const;

/** GPU-friendly motion & reduced-motion-safe animation presets. */
export const ANIMATION_TOKENS = {
  fast: "transition duration-150 ease-[var(--ease-royal)]",
  base: "transition duration-250 ease-[var(--ease-royal)]",
  slow: "transition duration-500 ease-[var(--ease-royal)]",
  imageZoom: "transition-transform duration-500 ease-[var(--ease-royal)] group-hover:scale-105",
  fadeUp: "animate-[var(--animate-fade-up)]",
  fadeIn: "animate-[var(--animate-fade-in)]",
  press: "active:scale-[0.99]",
} as const;

/** Storefront sharp-edge form input class (16px on mobile to avoid iOS zoom). */
export const STORE_FIELD =
  "h-11 w-full border border-line bg-ivory px-3.5 text-base text-ink placeholder:text-ink-soft/75 transition duration-150 focus-visible:border-gold-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/30 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm";

/** Admin royal parchment ledger form input class. */
export const ADMIN_FIELD =
  "h-11 w-full rounded-none border border-gold/45 bg-ivory/75 px-3 text-base text-ink placeholder:text-ink-soft/75 transition duration-150 focus-visible:border-gold-600 focus-visible:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/25 disabled:cursor-not-allowed disabled:opacity-50 sm:h-10 sm:text-sm";

/** Storefront editorial card surfaces. */
export const STORE_CARD = {
  base: "border border-line bg-ivory p-5 sm:p-6",
  elevated: "border border-gold/50 bg-ivory-dark p-6 shadow-[var(--shadow-float)] sm:p-8",
  sunken: "border border-line bg-sandal/50 p-5",
  brand: "bg-jaali-dark bg-maroon text-ivory p-6 sm:p-8",
} as const;

/** Admin Maharaja heritage card surface. */
export const ADMIN_CARD =
  "relative border border-gold/55 bg-[#fffdf8] p-4 shadow-[var(--shadow-card)] sm:p-6";

/** Semantic status badge tones (WCAG AA contrast >= 4.5:1). */
export const STATUS_BADGE = {
  neutral: "border border-gold/35 bg-sandal/70 text-ink",
  success: "border border-emerald/35 bg-emerald/10 text-emerald",
  danger: "border border-kumkum/35 bg-kumkum/10 text-kumkum",
  gold: "border border-gold/60 bg-gold-50 text-gold-800",
} as const;

export const TOKENS = {
  meta: DESIGN_META,
  focusRing: FOCUS_RING,
  touchTarget: TOUCH_TARGET,
  zIndex: Z_INDEX,
  gradients: GRADIENTS,
  typography: TYPOGRAPHY,
  layout: LAYOUT,
  buttons: BUTTON_TOKENS,
  adminButtons: ADMIN_BUTTON_TOKENS,
  nav: NAV_TOKENS,
  animation: ANIMATION_TOKENS,
  storeField: STORE_FIELD,
  adminField: ADMIN_FIELD,
  storeCard: STORE_CARD,
  adminCard: ADMIN_CARD,
  statusBadge: STATUS_BADGE,
} as const;
