# Keshora Luxe — Website

Royal (Rajwadi) jewellery e‑commerce site with gold‑rate pricing, in English, Gujarati and Hindi.

**Going live:** follow [DEPLOY.md](DEPLOY.md) (Vercel + Neon/Supabase + Cloudinary, domain and HTTPS), then work through **Admin → Launch checklist**. Security notes: [SECURITY.md](SECURITY.md).

## Run locally

```bash
npm install
cp .env.example .env          # set DATABASE_URL, DIRECT_URL (same value locally) and AUTH_SECRET
npm run db:migrate            # create tables
npm run db:seed               # sample catalogue (only adds what's missing)
npm run admin:create -- you@example.com "Your Name" OWNER   # first admin account
npm run dev                   # http://localhost:3000
```

## Admin panel — `/admin`

| Section | What it does | Who |
|---|---|---|
| Orders | List, search, status (packed → shipped → delivered), cancel with stock restore, notes, GST invoice | All |
| Pages & policies / Journal / FAQ | Edit text in 3 languages (simple Markdown with preview). Pages with `[[placeholders]]` can't be published | Manager+ |
| Enquiries / Appointments | Contact-form leads and bookings with status + notes | All |
| Messages | Every email / WhatsApp sent (or logged in test mode) | All |
| Coupons | % off, ₹ off, or % off making; min order, cap, dates, usage limit | Manager+ |
| Dashboard | Orders to pack, today's sales, counts, today's rates (warns if not updated today), to-do list, recent activity | All |
| Gold & metal rates | Set ₹/g per purity; saving re-prices every product and refreshes the website. Jumps over 25% need a confirm tick | All |
| Products | Add/edit/duplicate/delete, 3 languages, photo upload, stones, live price preview, draft/live | All (delete: Manager+) |
| Products → Import CSV | Add or update many products from a spreadsheet (matched by SKU; preview before saving; columns left out keep their values). Template and full export as CSV | All |
| Launch checklist | What is still missing before taking real orders: keys, test modes, store details, rates, photos, policies, test logins | Manager+ |
| Categories / Collections | Names in 3 languages, image, order, visibility, default making charge | Manager+ |
| Hero banners / Testimonials | Home page slides (photo, phone photo, optional background video) and customer quotes | Manager+ |
| Site photos & video | Photos/videos on the home bridal section, About, Bridal and Appointment pages | Manager+ |
| Store settings | Phone, WhatsApp, address, GSTIN, GST %, social links | Manager+ |
| Staff & roles | Add staff, change roles, reset passwords, deactivate | Owner |

Roles: **Owner** (everything), **Manager** (everything except staff), **Staff** (rates & products).
Images are stored in `./uploads` until `CLOUDINARY_URL` is set; then they go to Cloudinary.

| URL | Page |
|---|---|
| `/` · `/gu` · `/hi` | Home in English / Gujarati / Hindi |
| `/shop` | All jewellery, with filters (category, collection, occasion, purity, price) and sorting |
| `/category/[slug]` · `/collections` · `/collections/[slug]` | Category and collection listings |
| `/product/[slug]` | Product page: gallery, live price, price breakup, specs, WhatsApp enquiry |
| `/search?q=` | Search by name or SKU |
| `/gold-rate` | Today's rates and gold value calculator |
| `/design` | Design system preview |
| `/cart` · `/checkout` · `/login` | Cart (coupons, gift wrap), checkout, phone-OTP sign-in |
| `/account` · `/account/orders/[number]` | Customer orders, invoice download, addresses, profile |
| `/wishlist` | Saved pieces (stored on the device) |
| `/appointment` · `/contact` · `/track` | Book a store visit / video call, contact form, public order tracking |
| `/about` · `/bridal` · `/journal` · `/faq` | Heritage, bridal collection, articles, questions |
| `/size-guide` · `/jewellery-care` · `/certification` · `/policies/*` | Editable guides and policies (drafts are never shown) |
| `/sitemap.xml` · `/robots.txt` | Search engines (all 3 languages with hreflang) |
| `/admin` | Admin panel (sign-in required) |

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / server |
| `npm test` | Unit tests (pricing, cart, checkout, CSV, Markdown, translations…) |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript |
| `npm run vercel-build` | What Vercel runs: database migrations, then the build |
| `npm run db:migrate` / `db:seed` / `db:studio` | Database tools |

## Where things live

```
messages/{en,gu,hi}.json      UI text per language
prisma/schema.prisma          database schema
prisma/seed.ts                sample data loader (SEED_SAMPLES=0 skips sample products)
public/brand/                 logo, monogram, wordmark
public/placeholders/          placeholder jewellery art (replace with photos)
src/app/[locale]/(store)/     store pages
src/components/royal/         arches, dividers, mandala, palace skyline
src/components/store/         header, footer, product card, hero…
src/app/admin/                admin panel pages
src/lib/admin/                admin sign-in, roles, audit log, server actions
src/lib/catalog.ts            all store data queries (localised, priced at current rates)
src/lib/pricing.ts            gold‑rate pricing engine (+ tests)
src/lib/sample-data.ts        sample catalogue, rates and store details
```

## Payments, SMS and invoices

| Feature | Live (keys in `.env`) | Without keys |
|---|---|---|
| Phone OTP | `MSG91_AUTH_KEY` + `MSG91_OTP_TEMPLATE_ID` | `OTP_TEST_MODE=1` shows the code on screen (development only) |
| Online payment | `RAZORPAY_KEY_ID` + `RAZORPAY_KEY_SECRET` (+ `RAZORPAY_WEBHOOK_SECRET`) | `PAYMENTS_TEST_MODE=1` adds a test payment page (development only) |
| Cash on delivery | Admin → Store settings (on/off and order limit) | — |
| GST invoice PDF | Numbered KL/26-27/00001 per financial year; CGST+SGST in the store's state, IGST elsewhere | — |

**Remove `OTP_TEST_MODE` and `PAYMENTS_TEST_MODE` on the live server.** (They are ignored on Vercel production anyway, and the admin shows a warning banner while they are on.)
Razorpay webhook: `https://<domain>/api/razorpay/webhook` with events `payment.captured`, `order.paid`, `payment.failed`.

## Shipping & notifications

| Feature | Live | Without keys |
|---|---|---|
| Shipping | `SHIPROCKET_EMAIL` + `SHIPROCKET_PASSWORD` (+ `SHIPROCKET_PICKUP_LOCATION`): book courier, AWB, pickup, label from the order page; webhook `https://<domain>/api/courier/webhook` with `SHIPROCKET_WEBHOOK_TOKEN` | Staff type courier + AWB + tracking link by hand |
| Email | `RESEND_API_KEY` + `EMAIL_FROM` | Logged in Admin → Messages |
| WhatsApp | `WHATSAPP_TOKEN` + `WHATSAPP_PHONE_ID` (Meta Cloud API) | Logged in Admin → Messages |

WhatsApp templates to create in Meta Business Manager (each in en, gu, hi; body variables in this order):
`kl_order_confirmed` (name, order no., total, link) · `kl_order_shipped` (name, order no., courier, AWB, tracking link) ·
`kl_order_delivered` (name, order no., link) · `kl_order_cancelled` (name, order no.) · `kl_return_update` (name, order no., detail) ·
`kl_appointment` (name, date, time, visit type) · `kl_enquiry` (name) · `kl_staff_alert` (message, English only).

Order flow: Confirmed/Paid → Packed → Shipped → Delivered → (Return requested → Returned → Refunded). Every step is on the order timeline and messages the customer.

## Photos & video

- **Sample products** use library stock photos (`PRODUCT_MEDIA` in `src/lib/sample-data.ts`) so the shop looks finished. They show other jewellers' pieces — **demo only**: the Launch checklist stays red until each live product has a photo of your own piece. No drawn/generated stand-in art is used anywhere; a product without photos shows the CK monogram tile.
- **Mahal Dwar intro**: on a visitor's first page of each visit, carved palace doors open onto the site (`PalaceDoors.tsx`, CSS in `globals.css`). Skipped for reduced-motion visitors, on checkout/account/login/track, after the first page of a visit, and with `?intro=0` in the link (handy for sharing). Click, Escape or "Enter the Mahal" skips it.

- Built-in library: 58 photos + 3 background videos (free-licence Pexels stock) in `public/media/`, listed in `src/lib/media-library.ts`. 4K originals and credits: `media-library/` (git-ignored, see its README).
- Every admin image field has **Choose from library**; product photos don't (they must show your own pieces).
- Hero banners and category/collection pages take a wide **page header photo**; banners can also have a **background video**.
- Admin → **Site photos & video**: home bridal photo/video, About, Bridal and Appointment page photos.
- Videos load only after the page has finished loading, only when near the screen, use a lighter file on phones, and are skipped for reduce-motion / data-saver visitors.

## Content & SEO

- Editable text uses simple Markdown: `# heading`, `**bold**`, `- list`, `[link](/page)`, `| tables |`. It is rendered as plain React elements, never raw HTML.
- Policies ship as drafts with `[[placeholders]]` — fill them in under Admin → Pages & policies, then tick Published.
- Every page has a canonical URL and `en-IN` / `gu-IN` / `hi-IN` alternates; structured data covers the store (JewelryStore), products, breadcrumbs, FAQ and articles.
- `npm test` includes translation checks: same keys and `{variables}` in all three languages, nothing left in English.
