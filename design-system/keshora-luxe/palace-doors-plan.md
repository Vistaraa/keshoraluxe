# Mahal Dwar — Photorealistic Royal Palace Doors Plan

## 1. Research Summary
- **Reference Benchmark (User Screenshot):** Traditional Indian *Raja Nilai* / Rajasthani *Haveli* / *Mahal* carved teakwood double doors featuring:
  - Deeply hand-carved seasoned teak/rosewood panels with three-dimensional relief shadows.
  - A grand circular lotus-mandala relief carving split symmetrically across the vertical center meeting seam.
  - Ornate coffered rectangular floral & temple carvings above and below the central mandala.
  - Antique burnished brass/gold dome studs (*kheela*) along cross-rails and heavy brass ring knockers (*kundi*) / vertical temple handles flanking the center seam.
- **Web 3D Reveal Architecture:**
  - Use CSS 3D `perspective: 2200px` and `transform-style: preserve-3d` on the stage, with `transform-origin: left center` (left leaf) and `right center` (right leaf).
  - Each door leaf is a true 3D slab with a **front face** (photorealistic door image), **3D thickness edge** (`rotateY(±90deg)`), and **back face** (`rotateY(180deg)`) so the door never pops out at `90deg`.
  - Keep the stage backdrop transparent (with a fading golden threshold glow) so swinging the doors reveals the **live Keshora Luxe jewellery store** immediately behind the parting gap.

## 2. Asset Strategy
1. Generate a high-resolution, strictly straight-on orthographic front-elevation image of closed symmetrical carved Rajwadi palace double doors filling the frame edge-to-edge (`public/brand/palace-doors-raw.png`).
2. Inspect the generated image visually; align/mirror or crop cleanly down the center vertical seam (`x = 50%`) and export two seamless WebP halves:
   - `public/brand/door-left.webp` (`object-cover object-right` so the center seam & mandala stay locked at the middle on every screen ratio)
   - `public/brand/door-right.webp` (`object-cover object-left` so both leaves meet seamlessly at `50%`)
3. Remove temporary raw PNG after WebP conversion.

## 3. Code Changes & Verification
- Update `src/components/store/PalaceDoors.tsx` to render the 3D slab leaves (`door-left.webp` / `door-right.webp`), 3D thickness edge, back face, dynamic cast shadow, and subtle Keshora crest unseal.
- Update `src/app/globals.css` with 3D slab styles, realistic heavy timber inertia easing, golden threshold glow, and skip/reduced-motion rules.
- Verify on live `http://localhost:3000/`, plus `npm run typecheck`, `npm run lint`, and `npm test`.
