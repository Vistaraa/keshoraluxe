import "server-only";
import { db } from "@/lib/db";
import { testModeEnabled } from "@/lib/env";
import { emailMode, whatsappMode } from "@/lib/notify";
import { getStoreSettings } from "@/lib/settings";
import { smsMode } from "@/lib/shop/otp";
import { paymentMode } from "@/lib/shop/razorpay";
import { shiprocketEnabled } from "@/lib/shop/shiprocket";

export interface Check {
  label: string;
  ok: boolean;
  /** Required checks block launch; recommended ones are worth doing soon. */
  required: boolean;
  detail?: string;
  href?: string;
}
export interface CheckGroup {
  title: string;
  checks: Check[];
}

/** Built-in free-licence stock photos (fine for banners/pages; never the final photo of a product). */
const STOCK = "/media/library/";
const plural = (n: number, word: string, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;

/** Everything that should be true before the website takes real orders. */
export async function getLaunchChecks(): Promise<CheckGroup[]> {
  const store = await getStoreSettings();
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [rates, live, livePlaceholder, liveNoStock, categoriesPlaceholder, bannersPlaceholder, pages, testAdmins, owners] = await Promise.all([
    db.metalRate.findMany({ select: { purity: true, updatedAt: true } }),
    db.product.count({ where: { status: "LIVE" } }),
    // Live products with no photo of their own: every image is library stock (or none at all).
    db.product.count({ where: { status: "LIVE", images: { none: { NOT: { url: { startsWith: STOCK } } } } } }),
    db.product.count({ where: { status: "LIVE", stock: { lte: 0 } } }),
    db.category.count({ where: { image: { startsWith: STOCK } } }),
    db.banner.count({ where: { isActive: true, image: { startsWith: STOCK } } }),
    db.page.findMany({ select: { slug: true, kind: true, title: true, body: true, isPublished: true } }),
    db.adminUser.count({ where: { isActive: true, email: { endsWith: ".test" } } }),
    db.adminUser.count({ where: { isActive: true, role: "OWNER", NOT: { email: { endsWith: ".test" } } } }),
  ]);

  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const siteOk = /^https:\/\//.test(site) && !/localhost|your-domain|127\.0\.0\.1/.test(site);
  const onVercel = !!process.env.VERCEL;
  const rzpLive = (process.env.RAZORPAY_KEY_ID ?? "").startsWith("rzp_live_");
  const staleRates = rates.filter((r) => r.updatedAt < dayAgo).length;

  const hasPlaceholder = (body: unknown) => JSON.stringify(body ?? "").includes("[[");
  const policies = pages.filter((p) => p.kind === "policy");
  const policyIssues = policies.filter((p) => !p.isPublished || hasPlaceholder(p.body));
  const infoDrafts = pages.filter((p) => p.kind === "info" && hasPlaceholder(p.body));
  const titleOf = (p: (typeof pages)[number]) => (p.title as Record<string, string> | null)?.en ?? p.slug;

  const missingStore = (
    [
      ["legalName", "legal name"],
      ["phone", "phone"],
      ["email", "email"],
      ["address", "address"],
      ["state", "state"],
      ["gstin", "GSTIN"],
    ] as const
  )
    .filter(([k]) => !store[k])
    .map(([, label]) => label);

  return [
    {
      title: "Payments & login",
      checks: [
        {
          label: "Test modes are off",
          ok: !testModeEnabled("OTP_TEST_MODE") && !testModeEnabled("PAYMENTS_TEST_MODE"),
          required: true,
          detail: "Remove OTP_TEST_MODE and PAYMENTS_TEST_MODE from the hosting environment variables.",
        },
        {
          label: "Customer login by SMS code (MSG91)",
          ok: smsMode() === "msg91",
          required: true,
          detail: "Set MSG91_AUTH_KEY and MSG91_OTP_TEMPLATE_ID (DLT-approved template). Without them customers cannot sign in or check out.",
        },
        {
          label: "Online payments (Razorpay)",
          ok: paymentMode() === "razorpay" && !!process.env.RAZORPAY_WEBHOOK_SECRET,
          required: !store.codEnabled,
          detail: "Set RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET, and add the webhook in the Razorpay dashboard.",
        },
        {
          label: "Razorpay live keys (not test keys)",
          ok: rzpLive,
          required: false,
          detail: "Switch from rzp_test_… to rzp_live_… keys once a test order has gone through.",
        },
      ],
    },
    {
      title: "Hosting",
      checks: [
        {
          label: "Website address set",
          ok: siteOk,
          required: true,
          detail: siteOk ? site : "Set NEXT_PUBLIC_SITE_URL to your https:// domain — used in emails, invoices, sitemap and share links.",
        },
        {
          label: "Photo storage (Cloudinary)",
          ok: !!process.env.CLOUDINARY_URL,
          required: onVercel,
          detail: "Set CLOUDINARY_URL. Vercel cannot keep uploaded files, so photo uploads need Cloudinary there.",
        },
      ],
    },
    {
      title: "Store details",
      checks: [
        {
          label: "Contact & tax details",
          ok: missingStore.length === 0,
          required: true,
          detail: missingStore.length ? `Missing: ${missingStore.join(", ")}. These print on every GST invoice.` : undefined,
          href: "/admin/settings",
        },
        { label: "BIS hallmark licence number", ok: !!store.bisLicence, required: false, href: "/admin/settings" },
        { label: "WhatsApp number", ok: !!store.whatsapp, required: false, detail: "Powers the WhatsApp button and enquiry links.", href: "/admin/settings" },
        { label: "Pickup PIN code", ok: !!store.pickupPincode, required: false, detail: "Needed for courier delivery estimates.", href: "/admin/settings" },
      ],
    },
    {
      title: "Catalogue",
      checks: [
        {
          label: "Metal rates updated in the last 24 hours",
          ok: rates.length > 0 && staleRates === 0,
          required: true,
          detail: staleRates ? `${plural(staleRates, "rate")} older than a day.` : undefined,
          href: "/admin/rates",
        },
        { label: "Live products", ok: live > 0, required: true, detail: `${plural(live, "product")} live.`, href: "/admin/products" },
        {
          label: "Real photos on live products",
          ok: livePlaceholder === 0,
          required: true,
          detail: livePlaceholder
            ? `${plural(livePlaceholder, "live product")} only ${livePlaceholder === 1 ? "has" : "have"} library stock photos — these are sample pieces. Replace with photos of your own jewellery (or set them to Draft).`
            : undefined,
          href: "/admin/products?status=LIVE",
        },
        {
          label: "Your own photos on categories and hero banners",
          ok: categoriesPlaceholder === 0 && bannersPlaceholder === 0,
          required: false,
          detail:
            categoriesPlaceholder || bannersPlaceholder
              ? `${plural(categoriesPlaceholder, "category", "categories")} and ${plural(bannersPlaceholder, "banner")} use library stock photos — fine to launch, but your own shop photos feel more personal.`
              : undefined,
          href: "/admin/banners",
        },
        { label: "Live products in stock", ok: liveNoStock === 0, required: false, detail: liveNoStock ? `${plural(liveNoStock, "live product")} at 0 stock.` : undefined, href: "/admin/products?status=LIVE" },
      ],
    },
    {
      title: "Policies & content",
      checks: [
        {
          label: "Policies reviewed and published",
          ok: policies.length > 0 && policyIssues.length === 0,
          required: true,
          detail: policyIssues.length
            ? `Still draft or containing [[…]] blanks: ${policyIssues.map(titleOf).join(", ")}. Have them checked for your business.`
            : undefined,
          href: "/admin/pages",
        },
        {
          label: "Information pages completed",
          ok: infoDrafts.length === 0,
          required: false,
          detail: infoDrafts.length ? `Contain [[…]] blanks: ${infoDrafts.map(titleOf).join(", ")}.` : undefined,
          href: "/admin/pages",
        },
      ],
    },
    {
      title: "Messages & shipping",
      checks: [
        { label: "Order emails (Resend)", ok: emailMode() === "live", required: false, detail: "Set RESEND_API_KEY and EMAIL_FROM. Until then messages are only logged in Messages." },
        { label: "WhatsApp updates", ok: whatsappMode() === "live", required: false, detail: "Set WHATSAPP_TOKEN and WHATSAPP_PHONE_ID." },
        { label: "Shiprocket", ok: shiprocketEnabled(), required: false, detail: "Optional — without it, staff enter the courier and tracking number by hand." },
      ],
    },
    {
      title: "Admin accounts",
      checks: [
        { label: "Your own owner account", ok: owners > 0, required: true, detail: "Create an owner login with your real email in Staff & roles.", href: "/admin/staff" },
        {
          label: "Test accounts switched off",
          ok: testAdmins === 0,
          required: true,
          detail: testAdmins ? `${plural(testAdmins, "account")} ending in .test still active — deactivate after creating your own.` : undefined,
          href: "/admin/staff",
        },
      ],
    },
  ];
}
