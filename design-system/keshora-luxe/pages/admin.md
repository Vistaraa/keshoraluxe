# Keshora Admin Console — Page Override

> Overrides `design-system/keshora-luxe/MASTER.md` for all `/admin/**` routes (`src/app/admin/**`).
> **Design Dials:** Variance `3/10` (Structured Utility) | Motion `3/10` (Subtle) | Density `8/10` (Dense / Operations)

---

## 1. Visual Style & Surfaces
- **Tone:** Warm operational workspace inheriting Keshora brand identity (`maroon` sidebar `#5B0E1A`, crisp `white` `#FFFFFF` data cards over warm parchment `#F7F2E8` canvas, `1px solid #E3D2AD` borders).
- **Corner Radius:** `--radius-admin` (`0.375rem` / `6px`, `rounded-md`) for cards, inputs, selects, buttons, and status pills.
- **Shadows:** Minimal (`0 1px 2px rgba(42, 26, 18, 0.04)`); rely on crisp `1px` borders and surface contrast rather than heavy elevation.

## 2. Density & Spacing Override
- **Main Container:** `max-w-6xl`, padding `px-4 py-6 sm:px-8 sm:py-8` (`lg:pl-64` offset for fixed sidebar).
- **Card Padding:** `p-4 sm:p-5` (tighter than storefront `p-6 sm:p-8`).
- **Form Controls:** `h-10` (`40px`) on desktop, `min-h-11` (`44px`) on `<768px` touch screens; `text-base sm:text-sm` to prevent iOS zoom.

## 3. Navigation & Information Architecture
- **Grouped Sidebar (`Sidebar.tsx`):** Organize the 19 admin routes into 4 labeled groups:
  1. **Operations:** Dashboard, Orders, Enquiries, Appointments, Messages
  2. **Catalogue & Pricing:** Products, Categories, Collections, Gold & metal rates, Coupons
  3. **Storefront CMS:** Hero banners, Site photos & video, Pages & policies, Journal, FAQ, Testimonials
  4. **System:** Store settings, Staff & roles, Launch checklist
- **Accessibility:** Off-canvas mobile drawer must set `inert={!open}`, handle `Escape` to close, and use `44×44px` open/close triggers. Separate `View website` and `Sign out` visually.

## 4. Tables, Charts & Telemetry
- **No Emojis:** Replace decorative emojis (e.g., `🎉`) with `lucide-react` icons (`CheckCircle2`).
- **Responsive Data Views:** Orders and Products tables render stacked summary cards below `md` (`768px`) and full sortable tables (`aria-sort`) with sticky headers at `md+`.
- **Telemetry Freshness:** Always display last-updated timestamp and stale indicator (e.g., daily gold rate staleness banner).
- **Motion:** Fast state transitions (`150ms`), zero overshoot/bounce (`back.out` forbidden on tables and KPI cards).
