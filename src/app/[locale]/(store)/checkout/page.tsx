import type { Metadata } from "next";
import { IntlScope } from "@/components/IntlScope";
import Image from "next/image";
import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Check } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { OrnamentDivider } from "@/components/royal";
import { OrderSummary } from "@/components/shop/OrderSummary";
import { db } from "@/lib/db";
import { getStoreSettings } from "@/lib/settings";
import { getCartView } from "@/lib/shop/cart";
import { localePath, requireCustomer } from "@/lib/shop/customer";
import { paymentMode } from "@/lib/shop/razorpay";
import { formatINR } from "@/lib/pricing";
import { CheckoutClient } from "./CheckoutClient";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Checkout" });
  return { title: t("title"), robots: { index: false } };
}

export default async function CheckoutPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const customer = await requireCustomer(locale, "/checkout");
  const [t, cart, addresses, store] = await Promise.all([
    getTranslations("Checkout"),
    getCartView(locale),
    db.address.findMany({ where: { userId: customer.id }, orderBy: [{ isDefault: "desc" }, { id: "desc" }] }),
    getStoreSettings(),
  ]);
  if (!cart.totals || !cart.canCheckout) redirect(localePath(locale, "/cart"));

  return (
    <IntlScope namespaces={["Checkout"]}>
    <div className="container-royal py-10 sm:py-14">
      <h1 className="tracking-royal font-heading text-3xl font-semibold text-maroon uppercase sm:text-4xl">{t("title")}</h1>
      <OrnamentDivider className="mt-4 justify-start" />
      <nav aria-label={t("title")} className="mt-6">
        <ol className="flex flex-wrap items-center gap-2 text-xs font-heading tracking-[0.12em] uppercase sm:gap-4">
          <li className="flex items-center gap-1.5 text-emerald">
            <span className="grid size-6 place-items-center rounded-full border border-emerald bg-emerald text-ivory">
              <Check className="size-3.5" aria-hidden />
            </span>
            <Link href="/cart" className="hover:underline">
              {t("stepCart")}
            </Link>
          </li>
          <li aria-hidden className="h-px w-6 bg-gold sm:w-10" />
          <li aria-current="step" className="flex items-center gap-1.5 font-semibold text-maroon">
            <span className="grid size-6 place-items-center rounded-full border border-maroon bg-maroon text-gold-100 tabular-nums">
              2
            </span>
            <span>{t("stepDetails")}</span>
          </li>
          <li aria-hidden className="h-px w-6 bg-line sm:w-10" />
          <li className="flex items-center gap-1.5 text-ink-soft">
            <span className="grid size-6 place-items-center rounded-full border border-line bg-ivory tabular-nums">
              3
            </span>
            <span>{t("stepConfirm")}</span>
          </li>
        </ol>
      </nav>
      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_400px]">
        <CheckoutClient
          addresses={addresses.map((a) => ({ id: a.id, name: a.name, phone: a.phone, line1: a.line1, line2: a.line2, city: a.city, state: a.state, pincode: a.pincode }))}
          total={cart.totals.total}
          phone={customer.phone ?? ""}
          name={customer.name ?? ""}
          email={customer.email ?? ""}
          cod={{ enabled: store.codEnabled, limit: store.codLimit }}
          online={paymentMode()}
        />
        <aside className="border border-gold/50 bg-ivory-dark p-6 lg:sticky lg:top-36 lg:self-start">
          <ul className="mb-5 space-y-3 border-b border-line pb-5">
            {cart.lines.map((l) => (
              <li key={l.id} className="flex items-center gap-3">
                <span className="relative aspect-[4/5] w-12 shrink-0 overflow-hidden border border-line bg-sandal">
                  {l.image && <Image src={l.image} alt="" fill sizes="48px" unoptimized={l.image.endsWith(".svg")} className="object-cover" />}
                  <span className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-maroon text-[10px] text-gold-100">{l.quantity}</span>
                </span>
                <span className="flex-1 text-sm leading-snug text-maroon">{l.name}</span>
                <span className="text-sm tabular-nums">{l.lineTotal !== null ? formatINR(l.lineTotal, true) : ""}</span>
              </li>
            ))}
          </ul>
          <OrderSummary totals={cart.totals} />
        </aside>
      </div>
    </div>
    </IntlScope>
  );
}
