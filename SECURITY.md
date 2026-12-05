# Security review — Keshora Luxe

Review done in Phase 7, before launch: code and configuration only, no external penetration test. This file covers what protects the site, what changed during the review, known limitations, and how to report a problem.

## How the site is protected

**Admin sign-in**
- Passwords are hashed with bcrypt (cost 12).
- Sessions are signed JWTs in HttpOnly, SameSite=Lax cookies, marked Secure in production. Admin sessions last 12 hours.
- Admin and customer tokens use separate cookies and separate audiences, so one can never pass as the other.
- Failed logins are counted in the database per email + IP. After 5 failures in 15 minutes, that combination is locked out for the rest of the window. The count is shared by every server instance.
- A changed password, role or active status signs out all of that person's sessions (`AdminUser.tokenVersion`).
- Every admin page and every admin server action checks the role's permission on the server: Owner, Manager or Staff. Hiding a menu item is never the only protection.
- An activity log records rate changes, product edits, imports, order actions and staff changes.

**Customer sign-in**
- Customers sign in with a phone OTP. Codes are stored as HMAC hashes and expire after 5 minutes.
- At most 5 tries per code. Sends are limited per phone (5 per hour) and per IP (20 per hour), with a 30-second gap between sends.
- A customer can only see their own orders, invoices and addresses.
- Public order tracking needs both the order number and the phone number on the order, and gives the same answer for "no such order" and "wrong phone".

**Payments**
- Prices are always recalculated on the server from the current rate. Cart totals sent by the browser are never trusted.
- An order is marked Paid only after the Razorpay signature is verified (checkout callback) or a webhook with a valid HMAC signature arrives. Comparisons are timing-safe.
- Courier webhooks require a shared token, also compared timing-safely.

**Input and content**
- Every form and server action is validated with zod.
- Image URLs saved anywhere are restricted to this site's uploads, the built-in placeholders and Cloudinary.
- Uploads must really be JPG, PNG, WebP or AVIF: the file signature is checked, not only the name. They are limited to 8 MB and get random file names.
- CMS text uses a small Markdown renderer that escapes HTML. Links may only be http(s), mailto, tel or site-relative.
- Contact and appointment forms have a honeypot field, a minimum fill time and a limit of 5 per hour per IP.
- All database access goes through Prisma's parameterised queries.

**Browser security headers** (all pages)
- `Content-Security-Policy`:
  - Scripts from this site and Razorpay checkout only. Images from this site and Cloudinary.
  - No framing (`frame-ancestors 'none'`), `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`.
- `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`.
- `Permissions-Policy` turns off camera, microphone and location.
- `Strict-Transport-Security` (1 year) once the site runs on https.
- The `X-Powered-By` header is removed.

**Secrets**
- All keys are environment variables. `.env` is git-ignored.
- Development test modes (`OTP_TEST_MODE`, `PAYMENTS_TEST_MODE`) are ignored on the Vercel production deployment.
- The admin shows a warning banner while either test mode is on, and the Launch checklist lists them.

## Changes made during this review

1. **Login lockout moved to the database.** The previous in-memory counter reset on each serverless instance, so on Vercel it could be bypassed.
2. **Session invalidation added.** Previously a deactivated staff member's existing session stayed valid until it expired, up to 12 hours.
3. **Security headers and CSP added**, and `X-Powered-By` removed.
4. **Image URL allow-list** applied to every image field: products, categories, collections, banners, pages, journal. Before, any URL could be stored.
5. **Uploads refuse to save to disk on Vercel**, where the disk is temporary. Without this, photos would have been lost. Uploads there require Cloudinary.
6. **Test modes cannot be active on the live site**, even if left in the hosting settings.
7. A non-action helper was moved out of a `"use server"` file, so it can't be called from the browser as an endpoint.

## Checked and accepted

- **`npm audit`**:
  - A PostCSS advisory, reached through Next.js. It affects only the build step, not the running site. The fix requires Next.js 16; revisit when upgrading.
  - A `deepmerge-ts` advisory inside the Prisma command-line tool. It is used only to run migrations, not at runtime.
- **CSP allows inline scripts** (`'unsafe-inline'`). Next.js and next-intl inject small inline scripts. A nonce-based CSP would remove this, but it makes every page dynamic and slower. Worth revisiting if third-party scripts (analytics, chat) are added.
- **No rate limit on coupon-code attempts.** Coupons are short marketing codes, not secrets. If you create private high-value codes, make them long and random.
- **Public actions** reachable without signing in, all intentionally:
  - sign-in and OTP;
  - cart, coupon and gift note;
  - wishlist cards;
  - delivery check, order tracking, appointment slots;
  - contact and appointment forms.
  - Each validates its input and none exposes other customers' data.

## Owner to-do at launch

- Use a new, long `AUTH_SECRET` on the live site. Never reuse the development one.
- Create your own Owner account. Deactivate `owner@keshora.test` and any other `.test` accounts.
- Give staff their own logins with the lowest role that works. Deactivate them when they leave, which signs them out immediately.
- Turn on two-factor authentication on GitHub, Vercel, the database provider, Cloudinary and Razorpay. Those accounts can change the site even without the admin panel.
- Use Razorpay **live** keys only on the live site, and a different webhook secret from test mode.

## Reporting a problem

If you find a security problem, email the store at the address on the Contact page with "Security" in the subject. Do not test against real customer accounts or orders.
