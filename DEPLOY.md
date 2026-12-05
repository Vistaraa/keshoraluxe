# Going live — Keshora Luxe

Step-by-step guide for putting the website on the internet with **Vercel** (hosting), **Neon** or **Supabase** (database) and **Cloudinary** (photos), on your own domain with HTTPS.

Allow about two hours. After each part, the **Admin → Launch checklist** page shows what is still missing.

---

## 1. Accounts you need

| Service | Why | Cost to start |
|---|---|---|
| GitHub | Holds the code; Vercel deploys from it | Free |
| Vercel | Runs the website, HTTPS certificate included | Free (Hobby) is not for commercial use. Use **Pro** for a shop |
| Neon *or* Supabase | PostgreSQL database | Free tier is enough to start |
| Cloudinary | Product photos (resized and compressed automatically) | Free tier |
| Razorpay | Online payments | Per-transaction fee |
| MSG91 | SMS login codes (needs DLT registration of sender ID and template) | Pay per SMS |
| Resend *(optional)* | Order emails | Free tier |
| Meta WhatsApp Cloud API *(optional)* | WhatsApp order updates | Per conversation |
| Shiprocket *(optional)* | Courier booking and tracking | Per shipment |

Your domain can stay with its current registrar (GoDaddy, Hostinger, …). You only change DNS records.

---

## 2. Database

**Neon:** create a project in region **Asia Pacific (Singapore)** and copy two connection strings from the dashboard:
- **Pooled** (host contains `-pooler`) → `DATABASE_URL`
- **Direct** (pooling switched off) → `DIRECT_URL`

**Supabase:** Project → Connect → ORMs → Prisma:
- **Transaction pooler** (port 6543, add `?pgbouncer=true`) → `DATABASE_URL`
- **Session/direct** (port 5432) → `DIRECT_URL`

Tables are created automatically on every deploy (`prisma migrate deploy` runs in `vercel-build`).

---

## 3. Put the code on GitHub

```bash
git init && git add -A && git commit -m "Keshora Luxe website"
# create an empty PRIVATE repository on github.com, then:
git remote add origin https://github.com/<you>/keshora-web.git
git push -u origin main
```

`.env`, `uploads/` and the 4K `media-library/` folder are git-ignored (the website only needs the lighter copies in `public/media/`, which are committed). Never commit keys.

---

## 4. Create the Vercel project

1. vercel.com → **Add New → Project** → import the GitHub repository.
2. Framework preset: **Next.js**. Leave the build command empty: Vercel runs `npm run vercel-build` automatically.
3. Region: **Settings → Functions → Region → Mumbai (bom1)**, close to your customers and database.
4. Add the **Environment Variables** below (Production *and* Preview), then **Deploy**.

| Variable | Value |
|---|---|
| `DATABASE_URL` | pooled connection string |
| `DIRECT_URL` | direct connection string |
| `AUTH_SECRET` | new random value: `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`. Do **not** reuse the local one |
| `NEXT_PUBLIC_SITE_URL` | `https://www.your-domain.com` (no trailing slash) |
| `CLOUDINARY_URL` | Cloudinary dashboard → API environment variable (`cloudinary://key:secret@cloud`) |
| `MSG91_AUTH_KEY`, `MSG91_OTP_TEMPLATE_ID` | from MSG91 |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | start with `rzp_test_…` |
| `RAZORPAY_WEBHOOK_SECRET` | the secret you type when creating the webhook (step 7) |
| `RESEND_API_KEY`, `EMAIL_FROM` | optional |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID` | optional |
| `SHIPROCKET_EMAIL`, `SHIPROCKET_PASSWORD`, `SHIPROCKET_PICKUP_LOCATION`, `SHIPROCKET_WEBHOOK_TOKEN` | optional |

**Do not add** `OTP_TEST_MODE` or `PAYMENTS_TEST_MODE`. They are for development only. Production ignores them, but they would turn on in Preview deployments.

> After changing any variable, redeploy: **Deployments → ⋯ → Redeploy**. `NEXT_PUBLIC_SITE_URL` is built into the pages.

---

## 5. First data

Run once from your computer, pointing at the live database. Paste the **direct** string into both variables for this one command:

```bash
export DATABASE_URL="<direct string>" DIRECT_URL="<direct string>"
SEED_SAMPLES=0 npm run db:seed                                   # categories, collections, rates, pages — no sample products
npm run admin:create -- you@yourdomain.com "Your Name" OWNER     # prints your password once
unset DATABASE_URL DIRECT_URL
```

Then sign in at `https://<your-vercel-url>/admin` and:

1. **Store settings**: legal name, phone, WhatsApp, email, address, state, GSTIN, BIS licence, pickup PIN, COD limit.
2. **Gold & metal rates**: today's rates.
3. **Pages & policies**:
   - Fill every `[[…]]` blank in Shipping, Returns, Buyback, Privacy, Terms and Cancellation, and in the About story.
   - Have the policies checked for your business, then publish.
4. **Categories / Collections / Hero banners**: upload real photos.
5. **Products**: add products one by one, or use **Products → Import CSV**:
   - Download the template, fill it in Excel, and import as DRAFT.
   - Add photos, then set the products LIVE.
6. **Testimonials**: real customer quotes only.

Photos uploaded on your computer during development (`/api/uploads/…`) are **not** copied to the live site. Upload them again there.

---

## 6. Domain and HTTPS

1. Vercel → Project → **Settings → Domains** → add `your-domain.com` and `www.your-domain.com`. Choose **www** as primary; the bare domain redirects to it.
2. At your registrar, add the DNS records Vercel shows. Usually:
   - `A` record `@` → `76.76.21.21`
   - `CNAME` record `www` → `cname.vercel-dns.com`
3. Wait for both to show **Valid Configuration**. Vercel issues and renews the SSL certificate automatically.
4. Make sure `NEXT_PUBLIC_SITE_URL` is exactly the primary address (`https://www.your-domain.com`), then redeploy.

Keep existing **MX** records: they are your email. Only change `A`/`CNAME` for `@` and `www`.

---

## 7. Connect the services

**Razorpay** (Dashboard → Account & Settings → Webhooks → Add):
- URL: `https://www.your-domain.com/api/razorpay/webhook`
- Secret: same as `RAZORPAY_WEBHOOK_SECRET`
- Events: `payment.captured`, `order.paid`, `payment.failed`
- Razorpay also needs your website approved: add the domain in **Account & Settings → Website and app details**. Policy pages must be live first.

**MSG91:**
- Register the sender ID and an OTP template on the DLT portal (Jio/Vodafone/Airtel).
- Template text example: `##OTP## is your Keshora Luxe login code. Valid for 5 minutes.`

**Resend:**
- Add your domain and create the DNS records it shows (SPF/DKIM).
- `EMAIL_FROM` must use that domain.

**WhatsApp Cloud API:**
- Create the message templates listed in README.md and wait for Meta approval.
- Use a permanent system-user token.

**Shiprocket:**
- Settings → API → Webhooks.
- URL: `https://www.your-domain.com/api/courier/webhook`. Shiprocket rejects URLs that contain the word "shiprocket".
- Token: same as `SHIPROCKET_WEBHOOK_TOKEN`.

**Google:**
- Add the site in Google Search Console.
- Submit `https://www.your-domain.com/sitemap.xml`.

---

## 8. Test before announcing

With **test** Razorpay keys:

1. Phone login: the SMS code arrives.
2. Place an order with UPI test credentials. The order shows **Paid** in Admin → Orders, and the invoice PDF downloads with your GSTIN.
3. Place a COD order and confirm it in the admin.
4. Mark an order Shipped, then Delivered. The customer gets the email or WhatsApp, and `/track` shows the steps.
5. Cancel and refund one test order.
6. Open the site in Gujarati and Hindi on a phone.

Then:
- Switch Razorpay to **live** keys (`rzp_live_…`, new webhook secret for live mode) and redeploy.
- In **Staff & roles**, deactivate any test logins (`…@keshora.test`).
- Delete test orders' customers if you like.
- **Admin → Launch checklist** should show no red items.

---

## Day-to-day

- **Gold rate**: update every morning in Admin → Gold & metal rates. The dashboard warns when rates are older than today. All prices update at once.
- **Code updates**: push to GitHub and Vercel deploys automatically. Database changes (migrations) apply during the build.
- **Backups**:
  - Neon keeps point-in-time history (7 days on free, longer on paid).
  - Supabase Pro has daily backups.
  - Also download Admin → Products → Export monthly.
- **If something breaks**: Vercel → Deployments → pick the last good one → **Promote to Production** (instant rollback).
