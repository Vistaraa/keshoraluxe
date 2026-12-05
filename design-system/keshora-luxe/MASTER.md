# Keshora Luxe — Design System Master File

> **LOGIC:** When building or updating any page, first check `design-system/keshora-luxe/pages/[page-name].md`.
> If that file exists, its rules **override** this Master file.
> If not, strictly follow the rules below.

---

**Project:** Keshora Luxe (Rajwadi Heritage Fine Jewellery E-Commerce & Admin)
**Stack:** Next.js 15 (App Router) · React 19 · Tailwind CSS v4 (`@theme inline`) · `next-intl` (`en`, `gu`, `hi`) · Lucide React
**Design Dials (Storefront):** Variance `6/10` (Editorial Heritage) | Motion `5/10` (Ceremonial Standard) | Density `5/10` (Spacious Luxury)

---

## 1. Design Style

**Primary Style:** **Rajwadi Heritage Editorial** (Editorial Grid + Sacred Craft Architecture)
- **Visual Character:** Aged-ivory parchment (`#FBF6EC`) paired with deep royal maroon (`#5B0E1A`), kumkum (`#7A1424`), and brushed/polished 24K gold (`#C9A24A`). Sharp architectural edges (`0px` radius) on storefront cards, buttons, and inputs contrast with signature **Jharokha ogee arches** (`ArchFrame`), double hairline **Darbar borders** (`DarbarFrame`), subtle `jaali` lattice textures, and lotus/mandala ornaments.
- **Anti-Patterns (Avoid):**
  - Generic SaaS rounded-pill cards, neon/playful gradients, or cold slate grays on storefront pages.
  - Emojis as UI icons (always use `lucide-react` or custom royal SVG ornaments with `aria-hidden="true"`).
  - Hover-only controls on touch devices (quick-add, zoom, filters).
  - Blocking full-screen curtains that delay Largest Contentful Paint beyond `1.2s`.

---

## 2. Colors & Gradients

### 2.1 Brand Palette Tokens (`src/app/globals.css` `@theme inline`)

| Token | Hex | Role |
| :--- | :--- | :--- |
| `--color-gold-50` | `#FBF5E3` | Subtle gold callout surface (alerts, test code) |
| `--color-gold-100` | `#F5E6BD` | Light gold text/badges on maroon |
| `--color-gold-200` | `#ECD28E` | Secondary gold text on maroon (`9.31:1` contrast) |
| `--color-gold-300` | `#E6C36A` | Ornamental highlights, active borders on dark |
| `--color-gold-400` | `#D6B05A` | Mid-gold metallic stop |
| `--color-gold` | `#C9A24A` | Decorative rules, arch borders, non-text icons (`>= 3:1` on dark) |
| `--color-gold-600` | `#B8892B` | Focus outline & rich gold accent |
| `--color-gold-text` | `#73560D` | **WCAG AA small gold text on ivory (`6.36:1`) & sandal (`5.55:1`)** |
| `--color-gold-700` | `#8B6914` | Large display gold accent (`4.72:1` on ivory; avoid `<14px` on `ivory-dark`) |
| `--color-gold-800` | `#6B500F` | Deep bronze-gold text (`7.01:1` on ivory) |
| `--color-maroon-950` | `#2C050C` | Ticker bar, temple bands, deepest shadow |
| `--color-maroon-900` | `#3D0812` | High-contrast ink on gold surfaces (`8.23:1`) |
| `--color-maroon` | `#5B0E1A` | Primary brand dark surface & editorial headings (`12.80:1` on ivory) |
| `--color-maroon-700` | `#6B1220` | Elevated maroon hover/surface |
| `--color-kumkum` | `#7A1424` | Prices, primary emphasis, error/destructive emphasis (`9.98:1` on ivory) |
| `--color-kumkum-500` | `#9B2335` | Radial glow highlight inside maroon hero panels |
| `--color-ivory` | `#FBF6EC` | Primary storefront canvas |
| `--color-ivory-dark` | `#F6EEDD` | Alternate band / card container surface |
| `--color-sandal` | `#F3E6CC` | Highlighted panel / active selection tint |
| `--color-sandal-dark` | `#E8D5AE` | Pressed / deep warm surface |
| `--color-emerald` | `#0F4C3A` | Hallmarked / verified / success (`9.22:1` on ivory) |
| `--color-emerald-600` | `#17664F` | Hover emerald |
| `--color-ink` | `#2A1A12` | Primary body copy (`15.53:1` on ivory) |
| `--color-ink-soft` | `#5C4636` | Secondary body copy (`8.18:1` on ivory, `7.13:1` on sandal) |
| `--color-line` | `#E3D2AD` | Hairline dividers & input borders |

### 2.2 Semantic Surface & Text Tokens

| Semantic Token | Resolves To | Usage |
| :--- | :--- | :--- |
| `--color-surface` | `var(--color-ivory)` | Default page background |
| `--color-surface-elevated` | `var(--color-ivory-dark)` | Summary boxes, mega-menu cards, quote scrolls |
| `--color-surface-sunken` | `var(--color-sandal)` | Selected cards, badge/photo placeholders |
| `--color-surface-brand` | `var(--color-maroon)` | Hero, bridal section, footer, mobile drawer |
| `--color-text-primary` | `var(--color-ink)` | Body copy & form values |
| `--color-text-secondary` | `var(--color-ink-soft)` | Metadata, hints, captions (never use opacity below `/85`) |
| `--color-text-accent` | `var(--color-gold-text)` | Eyebrows, category tags, royal ledger keys |
| `--color-text-on-brand` | `var(--color-ivory)` | Body text on maroon (`12.80:1`) |
| `--color-border-subtle` | `var(--color-line)` | Section dividers, table rows, default inputs |
| `--color-border-strong` | `var(--color-gold)` | Active cards, Darbar frames, focused containers |
| `--color-focus-ring` | `var(--color-gold-600)` | Global keyboard focus indicator |

### 2.3 Signature Gradients & Textures (`globals.css` + `GRADIENTS` in `src/lib/design-tokens.ts`)
- **Polished Gold Metal (`--gradient-gold-metal` / `.bg-gold-metal`)**: `linear-gradient(135deg, #8b6914 0%, #e6c36a 28%, #f8e6a8 45%, #b8892b 62%, #e6c36a 82%, #8b6914 100%)` — always paired with dark `#3D0812` (`maroon-900`) text.
- **Royal Maroon Gradient (`--gradient-royal-maroon` / `.bg-royal-maroon`)**: `linear-gradient(135deg, #3d0812 0%, #5b0e1a 52%, #7a1424 100%)` — rich heritage canvas for darbar sections and promo banners.
- **Royal Aura (`--gradient-royal-aura` / `.bg-royal-aura`)**: `radial-gradient(ellipse at 50% 35%, rgba(155, 35, 53, 0.38) 0%, rgba(44, 5, 12, 0.96) 76%)` — vignette depth behind hero jewellery framing.
- **Gold Hairline (`--gradient-gold-hairline`)**: `linear-gradient(90deg, transparent 0%, rgba(201, 162, 74, 0.72) 50%, transparent 100%)` — ornamental divider fade.
- **Ivory Veil (`--gradient-ivory-veil` / `.bg-ivory-veil`)**: Bottom-edge parchment fade for scroll overflows.
- **Gold Shimmer Text (`.text-gold-shimmer`)**: Plays **once** on load (`3s ease-out 1.5s 1 both`) with solid `#F8E6A8` fallback for `forced-colors` / non-clipping contexts.
- **Jaali Patterns (`.bg-jaali`, `.bg-jaali-dark`)**: Low-opacity (`0.22` light / `0.10` dark) SVG circle-and-diamond lattice. Never place small `<14px` text directly over busy patterns without a solid/scrim backing.

---

## 3. Typography

Loaded self-hosted via `next/font/google` (`display: "swap"`):

| Role | CSS Variable | Font Family | Weights / Style | Usage |
| :--- | :--- | :--- | :--- | :--- |
| Heading | `--font-heading` | **Cinzel** | `400`, `600`, `700` (uppercase, `tracking-royal`) | Page titles, section headers, buttons, nav, prices, tabular stats |
| Display | `--font-display` | **Cormorant Garamond** | `400` italic, `600` normal | Product titles, italic eyebrows, editorial quotes, drop caps |
| Body / UI | `--font-sans` | **Mulish** | `400`, `500`, `600`, `700` | Body prose, form labels, inputs, tables, policies |
| Gujarati | `--font-gujarati` | **Noto Serif Gujarati** | `preload: false` (unicode-range) | Automatic script fallback for `/gu` |
| Hindi | `--font-devanagari` | **Tiro Devanagari Hindi** | `400`, `preload: false` (unicode-range) | Automatic script fallback for `/hi` |

### Type Scale & Rules
- **Display Hero (`h1`)**: `clamp(1.875rem, 4vw, 3.6rem)` (`30px`–`57.6px`), `leading-[1.1]`
- **Section Heading (`h2`)**: `text-2xl sm:text-4xl` (`24px`–`36px`), `leading-tight`
- **Card / Product Title (`h3`)**: `text-lg sm:text-xl` (`18px`–`20px`) in `Cormorant Garamond`
- **Body Copy**: `16px` (`1rem`), `leading-relaxed` (`1.625`), max measure `65–75ch` (`max-w-2xl` / `max-w-3xl`)
- **UI & Form Inputs**: Minimum `16px` (`text-base`) on `<640px` viewports to prevent iOS Safari zoom; minimum `12px` (`text-xs`) for badges, breadcrumbs, and table headers (avoid `9px–11px` micro-text).
- **Indic Script Protection**: `html:lang(gu)` and `html:lang(hi)` reset `letter-spacing: 0 !important` on typography elements so conjuncts and shirorekha stay intact, while **preserving tracking on `[data-preserve-tracking]` and numeric/OTP inputs**.
- **Tabular Figures**: Always apply `tabular-nums` to INR prices, weights, rates, countdowns, and order numbers.

---

## 4. Spacing, Radii & Elevation

### 4.1 Spacing Scale (4px / 8px Grid)

| Token | Value | Storefront Usage |
| :--- | :--- | :--- |
| `--space-1` | `0.25rem` (`4px`) | Tight badge/icon offset |
| `--space-2` | `0.5rem` (`8px`) | Minimum gap between adjacent touch targets |
| `--space-3` | `0.75rem` (`12px`) | Form grid gaps, compact pill padding |
| `--space-4` | `1rem` (`16px`) | Mobile container gutter, card internal gaps |
| `--space-5` | `1.25rem` (`20px`) | Compact storefront card padding |
| `--space-6` | `1.5rem` (`24px`) | Tablet gutter, summary box padding |
| `--space-8` | `2rem` (`32px`) | Desktop gutter, grid column gaps |
| `--space-10` | `2.5rem` (`40px`) | Compact subsection padding |
| `--space-12` | `3rem` (`48px`) | Subsection spacing |
| `--space-16` | `4rem` (`64px`) | Mobile section vertical padding |
| `--space-20` | `5rem` (`80px`) | Desktop header clearance & mobile bottom nav offset |
| `--space-24` | `6rem` (`96px`) | Desktop section vertical padding (`--header-desktop: 5rem`, `--touch-min: 2.75rem`) |

### 4.2 Container, Radii & Shadows
- **Container (`.container-royal`)**: `max-width: 80rem` (`1280px`), centered, horizontal padding `1rem` → `1.5rem` (`sm`) → `2rem` (`lg`).
- **Radii**:
  - `--radius-store`: `0px` (sharp architectural luxury on storefront buttons, inputs, cards, summaries)
  - `--radius-admin`: `0.375rem` (`6px`, `rounded-md` for admin cards, inputs, buttons)
  - `--radius-pill`: `9999px` (circular seals, wishlist buttons, filter pills, avatars)
- **Elevation**:
  - `--shadow-card`: `0 1px 2px rgba(42, 26, 18, 0.05)`
  - `--shadow-float`: `0 10px 30px -18px rgba(61, 8, 18, 0.45)`
  - `--shadow-modal`: `0 24px 48px -16px rgba(44, 5, 12, 0.45)`
  - `--shadow-gold-glow`: `0 6px 20px -8px rgba(139, 105, 20, 0.70)`

---

## 5. Buttons, Inputs & Cards

### 5.1 Buttons (`src/components/ui/Button.tsx` ← `BUTTON_TOKENS` in `src/lib/design-tokens.ts`)
- **Touch Target Rule**: All interactive buttons and icon controls meet `>= 44×44px` on touch viewports (`min-h-11` / `size-11`; `sm` size uses `min-h-11 sm:min-h-9`).
- **Hierarchy (One Primary CTA per screen/card)**:
  - `gold`: Primary revenue CTA (Hero CTA, Add to Cart, Place Order) — `.bg-gold-metal`, `text-maroon-900`, hover sweeps gradient `bg-left` → `bg-right`.
  - `maroon`: Secondary solid CTA (Buy Now, Apply, Submit Enquiry) — `bg-maroon text-gold-200 hover:bg-kumkum`.
  - `outline` / `outline-light`: Tertiary / dark-surface secondary action.
  - `ghost`: Inline text action (`Book Trial`, `Continue Shopping`).
- **States**: `cursor-pointer`, `transition duration-200`, `active:scale-[0.99]`, `disabled:opacity-50 disabled:pointer-events-none`, clear `focus-visible:outline-2 focus-visible:outline-gold-600 focus-visible:outline-offset-2`.

### 5.2 Form Inputs & Validation
- Unified via `src/lib/design-tokens.ts` (`FIELD_CLASS` / `<FormField>`):
  - Minimum height `h-11` (`44px`) or `h-12` (`48px`), `1px solid var(--color-line)`, `bg-ivory`, `text-base sm:text-sm` (`16px` on mobile).
  - Visible `<label>` above every control (never placeholder-only).
  - Focus state: `focus-visible:border-gold-600 focus-visible:ring-2 focus-visible:ring-gold/30`.
  - Error state: `aria-invalid="true"`, `aria-describedby` linking to inline `<p role="alert">` error below field; multi-field failures focus a top `role="alert"` summary.

### 5.3 Cards
- **Product Card**: `ArchFrame` (`aspect-[4/5]`), `44×44px` wishlist toggle, visible Quick-Add on touch devices + hover reveal on desktop, max 4 metadata lines below image (Category → Name → Purity/Weight → INR Price).
- **Editorial / Summary Card**: `border border-gold/50 bg-ivory-dark p-6` (sharp corners, optional inner `5px` hairline frame).

---

## 6. Navigation & Layering (Z-Index Scale)

| Layer | Z-Index Token | Value | Components |
| :--- | :--- | :--- | :--- |
| Sticky Sub-bars | `--z-sticky` | `30` | Mobile PLP filter bar, PDP sticky buy bar |
| Header & Bottom Nav | `--z-header` | `40` | Store `Header`, `MobileBottomNav`, `WhatsAppFloat` |
| Drawers & Mega-Menu | `--z-drawer` | `50` | `MobileMenu`, PLP filter drawer, Admin `Sidebar` |
| Modals & Lightbox | `--z-modal` | `60` | Product image zoom lightbox, confirmation dialogs |
| Toasts & Notifications | `--z-toast` | `70` | `Toaster` (`aria-live="polite"`) |
| Ceremonial Curtain | `--z-curtain` | `100` | `PalaceDoors` (first-visit only, `<= 1.2s` or skip) |

### Navigation Patterns
- **Desktop (`>= 1024px`)**: Sticky header (`h-20`) with inline search bar, wordmark, utility icons (`Search`, `Account`, `Wishlist`, `Cart + CartBadge`), and single-row nav with `Escape`-dismissible mega-menu.
- **Mobile (`< 1024px`)**: Top bar (`h-16`) with `44×44px` drawer trigger, centered wordmark, search + language toggle + cart; fixed 5-tab `MobileBottomNav` (`Home`, `Jewellery`, `Wishlist`, `Cart` with badge, `Account`) with active route indicator (`aria-current="page"`) and `pb-[env(safe-area-inset-bottom)]`.
- **Breadcrumbs**: Required on all PLP, PDP, CMS, and Checkout/Account subpages (`BreadcrumbList` JSON-LD + `aria-current="page"`).

---

## 7. Animations & Motion

- **Motion Tokens (`globals.css`)**:
  - `--duration-fast: 150ms` (micro-interactions, button hover, focus ring)
  - `--duration-base: 250ms` (drawers, accordions, mega-menu)
  - `--duration-slow: 500ms` (image zoom, card underline sweep)
  - `--ease-royal: cubic-bezier(0.2, 0.7, 0.2, 1)` (decelerate on enter)
  - `--ease-exit: cubic-bezier(0.4, 0, 1, 1)` (accelerate on exit, ~65% of enter duration)
- **Rules**:
  - Animate `transform` and `opacity` only (no animating `width`, `height`, `top`, `left`).
  - Every auto-moving element (`RateTicker` marquee, `HeroSlider` carousel) must provide a visible **Pause / Play** button and pause on focus/hover.
  - Global `@media (prefers-reduced-motion: reduce)` disables all non-essential loops, curtains, and scroll reveals immediately.

---

## 8. Responsive Layouts

- **Breakpoints**: `375px` (base mobile) → `640px` (`sm`) → `768px` (`md`) → `1024px` (`lg`, desktop nav switch) → `1280px` (`xl`).
- **Rules**:
  - `min-h-dvh` on root `<body>` (never `100vh`).
  - `<main className="pb-20 lg:pb-0">` reserves space for `MobileBottomNav` + safe-area inset.
  - Zero horizontal page overflow at `375px`; horizontal scroll strips (`snap-x`) must stay strictly scoped inside bounded containers.
  - Data tables (Admin Orders/Products) render stacked mobile cards below `md` (`768px`) and tabular layout at `md+`.

---

## 9. Accessibility Checklist (WCAG 2.1 / 2.2 AA)

- [ ] **Contrast**: All normal text `>= 4.5:1`, large text & UI borders/icons `>= 3:1` (use `text-gold-text` `#73560D` instead of `#8B6914` on `ivory-dark`/`sandal`).
- [ ] **Skip Link & Landmarks**: `Skip to main content` link targeting `<main id="main-content">`; one `<h1>` per page; sequential `h1 → h2 → h3`.
- [ ] **Keyboard & Focus**: Visible `2px` focus ring (`outline-gold-600`); `Escape` closes drawers, mega-menus, modals, and lightboxes; off-screen drawers use `inert`.
- [ ] **Touch Targets**: All buttons, links in icon rows, quantity steppers, and carousel controls `>= 44×44px` with `>= 8px` spacing.
- [ ] **Live Regions**: Form errors (`role="alert"`), toasts (`aria-live="polite"`), gold calculator output (`aria-live="polite"`), and dynamic cart counts announce cleanly without stealing focus.
- [ ] **Motion Controls**: Pause/Play buttons on `RateTicker` and `HeroSlider`; full `prefers-reduced-motion` support.
