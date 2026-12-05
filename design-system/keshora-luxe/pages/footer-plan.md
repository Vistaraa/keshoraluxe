# Keshora Luxe — Classic Heritage Footer Plan

## Issues Caught on Visual Inspection
1. **Skyline Contrast Bug:** `bg-maroon-950` on the outer `<footer>` turned the area behind `PalaceSkyline` dark maroon, hiding the palace domes silhouette instead of letting it stand crisply against the ivory canvas.
2. **Excessive Vertical Height:** Placing a large centered crest + tagline + divider *above* the link columns pushed the footer height past `800px`, hiding the 4 link columns below the fold when scrolling down.

## Final Classic Layout (Tanishq / Cartier Proportions)
1. **Crisp Skyline Edge:** Keep `<footer>` background transparent so `PalaceSkyline` renders cleanly against `#FBF6EC` ivory, followed immediately by `.rule-double` inside `.bg-jaali-dark bg-maroon`.
2. **Unified 5-Column Grid (`lg:grid-cols-[1.45fr_1fr_1fr_1fr_1.35fr]`):**
   - **Column 1 (Brand):** Full crest (`logo-full.png`), tagline, social icons (`44×44px`), and subtle `LanguageSwitcher`.
   - **Column 2 (Shop — 7 links):** Top 6 categories + *Today's Gold Rate*.
   - **Column 3 (Client Care — 7 links):** *Book a Visit*, *Track Order*, *Our Heritage*, *Journal*, *Size Guide*, *Jewellery Care*, *FAQ*.
   - **Column 4 (Policies — 7 links):** *Hallmark & Certification*, *Shipping*, *Returns & Exchange*, *Lifetime Buyback*, *Cancellation*, *Privacy Policy*, *Terms & Conditions*.
   - **Column 5 (Visit & Concierge):** Real store address or `conciergeNote`, hours, phone/WhatsApp/email, plus subtle `Book a Visit →` and `Contact Us →` links.
3. **Quiet Colophon & Mobile Clearance:** `OrnamentDivider`, single-row copyright/GSTIN/BIS + quiet `t("secure")` text, and `.bg-temple` with `pb-16 lg:pb-0` on the bottom dark strip so `PalaceSkyline` stays ivory-backed.
