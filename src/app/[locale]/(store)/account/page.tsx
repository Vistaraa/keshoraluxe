import type { Metadata } from "next";
import Image from "next/image";
import { IntlScope } from "@/components/IntlScope";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import {
  CalendarHeart,
  ChevronRight,
  Heart,
  MapPin,
  MessageSquareText,
  Package,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { CornerFlourish, Lotus, OrnamentDivider } from "@/components/royal";
import { LinkButton } from "@/components/ui/Button";
import { NoPhoto } from "@/components/store/NoPhoto";
import { db } from "@/lib/db";
import { formatINR } from "@/lib/pricing";
import { requireCustomer } from "@/lib/shop/customer";
import { formatPhone, maskPhone } from "@/lib/shop/phone";
import {
  AddressBook,
  LogoutButton,
  MaskedPhonePill,
  ProfileForm,
  SecurityVaultPanel,
  type AccountAddressItem,
} from "./AccountClient";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string }> };

function pickName(translations: { locale: string; name: string }[], locale: string, fallback: string) {
  return (
    translations.find((tr) => tr.locale === locale)?.name ??
    translations.find((tr) => tr.locale === "en")?.name ??
    translations[0]?.name ??
    fallback
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Account" });
  return { title: t("title"), robots: { index: false } };
}

export default async function AccountPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const customer = await requireCustomer(locale, "/account");

  const [t, tOrder, format, orders, addresses, wishlistCount, wishlistPreview, appointments, enquiries] = await Promise.all([
    getTranslations("Account"),
    getTranslations("Order"),
    getFormatter(),
    db.order.findMany({
      where: { userId: customer.id },
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { items: true } } },
      take: 50,
    }),
    db.address.findMany({
      where: { userId: customer.id },
      orderBy: [{ isDefault: "desc" }, { id: "desc" }],
    }),
    db.wishlistItem.count({
      where: { userId: customer.id, product: { status: "LIVE" } },
    }),
    db.wishlistItem.findMany({
      where: { userId: customer.id, product: { status: "LIVE" } },
      include: {
        product: {
          include: {
            translations: true,
            images: { orderBy: { sortOrder: "asc" }, take: 1 },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 4,
    }),
    customer.phone
      ? db.appointment.findMany({
          where: { phone: customer.phone },
          orderBy: { date: "desc" },
          take: 10,
        })
      : Promise.resolve([]),
    db.enquiry.findMany({
      where: {
        OR: [{ userId: customer.id }, ...(customer.phone ? [{ phone: customer.phone }] : [])],
      },
      include: { product: { include: { translations: true } } },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  const lastLoginFormatted = customer.lastLoginAt
    ? format.dateTime(customer.lastLoginAt, { dateStyle: "medium", timeStyle: "short" })
    : null;

  const addressItems: AccountAddressItem[] = addresses.map((a) => ({
    id: a.id,
    name: a.name,
    phone: a.phone,
    maskedPhone: maskPhone(a.phone),
    line1: a.line1,
    line2: a.line2,
    city: a.city,
    state: a.state,
    pincode: a.pincode,
    gstin: a.gstin,
    isDefault: a.isDefault,
  }));

  return (
    <IntlScope namespaces={["Account"]}>
      <>
        {/* ── Royal Patron Sanctuary Banner ─────────────────────────────── */}
        <header className="bg-jaali-dark relative overflow-hidden bg-maroon text-ivory">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_25%,rgba(155,35,53,0.58),rgba(44,5,12,0.55)_70%)]"
          />
          <div aria-hidden className="pointer-events-none absolute inset-4 hidden border border-gold/30 sm:block" />
          <CornerFlourish className="pointer-events-none absolute top-2.5 left-2.5 size-10 text-gold-300/75 sm:top-4 sm:left-4 sm:size-12" />
          <CornerFlourish className="pointer-events-none absolute top-2.5 right-2.5 size-10 rotate-90 text-gold-300/75 sm:top-4 sm:right-4 sm:size-12" />
          <CornerFlourish className="pointer-events-none absolute right-2.5 bottom-2.5 size-10 rotate-180 text-gold-300/75 sm:right-4 sm:bottom-4 sm:size-12" />
          <CornerFlourish className="pointer-events-none absolute bottom-2.5 left-2.5 size-10 -rotate-90 text-gold-300/75 sm:bottom-4 sm:left-4 sm:size-12" />

          <div className="container-royal relative py-10 sm:py-14">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="font-display text-base text-gold-200 italic sm:text-lg">
                  {t("eyebrow")} · {customer.name ? t("hello", { name: customer.name.split(" ")[0] }) : t("helloGuest")}
                </p>
                <h1 className="text-gold-metal tracking-royal mt-1 font-heading text-3xl font-semibold uppercase sm:text-4xl">
                  {t("title")}
                </h1>
                {customer.phone && (
                  <MaskedPhonePill
                    masked={maskPhone(customer.phone)}
                    full={formatPhone(customer.phone)}
                  />
                )}
              </div>
              <LogoutButton variant="outline-light" />
            </div>
            <OrnamentDivider tone="light" className="mt-6 justify-start" />

            {/* Telemetry Stats Bar */}
            <dl className="mt-7 grid grid-cols-2 gap-3 border-t border-gold/25 pt-6 sm:grid-cols-4 sm:gap-5">
              <div className="border border-gold/30 bg-maroon-950/55 px-3.5 py-3 sm:px-5">
                <dt className="font-heading text-[10px] tracking-[0.16em] text-gold-200/80 uppercase sm:text-xs">
                  {t("statOrders")}
                </dt>
                <dd className="mt-1 font-heading text-xl font-semibold text-gold-100 tabular-nums sm:text-2xl">
                  {orders.length}
                </dd>
              </div>
              <div className="border border-gold/30 bg-maroon-950/55 px-3.5 py-3 sm:px-5">
                <dt className="font-heading text-[10px] tracking-[0.16em] text-gold-200/80 uppercase sm:text-xs">
                  {t("statAddresses")}
                </dt>
                <dd className="mt-1 font-heading text-xl font-semibold text-gold-100 tabular-nums sm:text-2xl">
                  {addresses.length}
                </dd>
              </div>
              <div className="border border-gold/30 bg-maroon-950/55 px-3.5 py-3 sm:px-5">
                <dt className="font-heading text-[10px] tracking-[0.16em] text-gold-200/80 uppercase sm:text-xs">
                  {t("statWishlist")}
                </dt>
                <dd className="mt-1 font-heading text-xl font-semibold text-gold-100 tabular-nums sm:text-2xl">
                  {wishlistCount}
                </dd>
              </div>
              <div className="border border-gold/30 bg-maroon-950/55 px-3.5 py-3 sm:px-5">
                <dt className="font-heading text-[10px] tracking-[0.16em] text-gold-200/80 uppercase sm:text-xs">
                  {t("statStatusSub")}
                </dt>
                <dd className="mt-1 flex items-center gap-1.5 font-heading text-sm font-semibold text-gold-100 sm:text-lg">
                  <ShieldCheck className="size-4 shrink-0 text-gold-300" aria-hidden />
                  <span className="truncate">{t("statStatus")}</span>
                </dd>
              </div>
            </dl>
          </div>
        </header>
        <div aria-hidden className="bg-temple h-3 bg-maroon-950 opacity-85" />

        {/* ── Two-Column Maharaja Treasury Registry ─────────────────────── */}
        <div className="container-royal grid gap-8 py-10 lg:grid-cols-[1.4fr_1fr] lg:py-14">
          {/* Left Column: Orders, Showroom Visits, Enquiries & Wishlist */}
          <div className="space-y-8">
            {/* Orders */}
            <section className="bg-jaali relative border border-gold/55 bg-ivory-dark/75 p-5 shadow-[var(--shadow-card)] sm:p-7">
              <div aria-hidden className="pointer-events-none absolute inset-[5px] border border-gold/25" />
              <CornerFlourish className="pointer-events-none absolute -top-px -left-px size-8 text-gold/75" />
              <CornerFlourish className="pointer-events-none absolute -top-px -right-px size-8 rotate-90 text-gold/75" />

              <h2 className="tracking-royal relative mb-5 flex items-center gap-2.5 border-b border-gold/40 pb-3.5 font-heading text-sm font-semibold text-maroon uppercase">
                <Lotus className="h-4 shrink-0 text-gold" />
                {t("orders")}
              </h2>

              {orders.length === 0 ? (
                <div className="relative py-10 text-center text-ink-soft">
                  <Package className="mx-auto mb-3 size-10 text-gold" strokeWidth={1.2} />
                  <p className="font-display text-xl text-maroon italic">{t("noOrders")}</p>
                  <LinkButton href="/shop" size="md" className="mt-6">
                    {t("shopCta")}
                  </LinkButton>
                </div>
              ) : (
                <ul className="relative divide-y divide-gold/25">
                  {orders.map((o) => (
                    <li key={o.id}>
                      <Link
                        href={`/account/orders/${o.number}`}
                        className="group -mx-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 py-4 transition hover:bg-ivory sm:flex-nowrap"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="flex items-center gap-2 font-heading text-sm font-semibold text-maroon sm:text-base">
                            <span aria-hidden className="size-1.5 shrink-0 rotate-45 bg-gold" />
                            <span>
                              {t("order")} {o.number}
                            </span>
                          </p>
                          <p className="mt-1 pl-3.5 text-xs text-ink-soft">
                            {t("placedOn", { date: format.dateTime(o.createdAt, { dateStyle: "medium" }) })} ·{" "}
                            {t("items", { count: o._count.items })}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 pl-3.5 sm:pl-0">
                          <div className="text-left sm:text-right">
                            <p className="font-heading text-base font-semibold text-kumkum tabular-nums">
                              {formatINR(Number(o.total))}
                            </p>
                            <span
                              className={`mt-0.5 inline-block border px-2 py-0.5 text-[11px] font-medium ${
                                o.status === "PENDING"
                                  ? "border-gold/60 bg-gold-50 text-gold-800"
                                  : o.status === "CANCELLED"
                                    ? "border-kumkum/35 bg-kumkum/5 text-kumkum"
                                    : "border-emerald/35 bg-emerald/5 text-emerald"
                              }`}
                            >
                              {tOrder(`status_${o.status}`)}
                            </span>
                          </div>
                          <ChevronRight className="size-4 shrink-0 text-gold-text transition-transform duration-200 group-hover:translate-x-1" aria-hidden />
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Saved Wishlist Preview */}
            <section className="relative border border-gold/55 bg-ivory-dark/75 p-5 shadow-[var(--shadow-card)] sm:p-7">
              <div aria-hidden className="pointer-events-none absolute inset-[5px] border border-gold/25" />
              <CornerFlourish className="pointer-events-none absolute -top-px -left-px size-8 text-gold/75" />
              <CornerFlourish className="pointer-events-none absolute -top-px -right-px size-8 rotate-90 text-gold/75" />

              <div className="relative mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-gold/40 pb-3.5">
                <h2 className="tracking-royal flex items-center gap-2.5 font-heading text-sm font-semibold text-maroon uppercase">
                  <Heart className="size-4 shrink-0 text-gold-text" aria-hidden />
                  {t("wishlistTitle")}
                </h2>
                <Link
                  href="/wishlist"
                  className="inline-flex items-center gap-1 font-heading text-[11px] tracking-[0.14em] text-maroon uppercase hover:text-kumkum"
                >
                  {t("viewAllWishlist")} <ChevronRight className="size-3.5" aria-hidden />
                </Link>
              </div>

              {wishlistPreview.length === 0 ? (
                <p className="relative text-sm text-ink-soft">{t("noWishlist")}</p>
              ) : (
                <ul className="relative grid gap-3 sm:grid-cols-2">
                  {wishlistPreview.map((item) => {
                    const p = item.product;
                    const name = pickName(p.translations, locale, p.sku);
                    const img = p.images[0]?.url ?? null;
                    return (
                      <li key={item.id}>
                        <Link
                          href={`/product/${p.slug}`}
                          className="group flex items-center gap-3 border border-gold/40 bg-ivory p-2.5 transition hover:border-maroon"
                        >
                          <div className="relative size-14 shrink-0 overflow-hidden border border-gold/30 bg-sandal">
                            {img ? (
                              <Image src={img} alt={name} width={56} height={56} className="size-full object-cover" />
                            ) : (
                              <NoPhoto />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-display text-base font-medium text-maroon group-hover:text-kumkum">
                              {name}
                            </p>
                            {p.cachedPrice && (
                              <p className="mt-0.5 font-heading text-xs font-semibold text-ink-soft tabular-nums">
                                {formatINR(Number(p.cachedPrice))}
                              </p>
                            )}
                          </div>
                          <ChevronRight className="size-4 shrink-0 text-gold-text transition group-hover:translate-x-0.5" aria-hidden />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* Showroom Visits & Enquiries */}
            <section className="relative border border-gold/55 bg-ivory-dark/75 p-5 shadow-[var(--shadow-card)] sm:p-7">
              <div aria-hidden className="pointer-events-none absolute inset-[5px] border border-gold/25" />
              <CornerFlourish className="pointer-events-none absolute -top-px -left-px size-8 text-gold/75" />
              <CornerFlourish className="pointer-events-none absolute -top-px -right-px size-8 rotate-90 text-gold/75" />

              <div className="relative mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-gold/40 pb-3.5">
                <h2 className="tracking-royal flex items-center gap-2.5 font-heading text-sm font-semibold text-maroon uppercase">
                  <CalendarHeart className="size-4 shrink-0 text-gold-text" aria-hidden />
                  {t("appointmentsTitle")}
                </h2>
                <Link
                  href="/appointment"
                  className="inline-flex items-center gap-1 font-heading text-[11px] tracking-[0.14em] text-maroon uppercase hover:text-kumkum"
                >
                  {t("bookVisit")} <ChevronRight className="size-3.5" aria-hidden />
                </Link>
              </div>

              {appointments.length === 0 ? (
                <p className="relative text-sm text-ink-soft">{t("noAppointments")}</p>
              ) : (
                <ul className="relative space-y-2.5">
                  {appointments.map((ap) => (
                    <li key={ap.id} className="flex flex-wrap items-center justify-between gap-2 border border-gold/35 bg-ivory px-3.5 py-2.5 text-sm">
                      <div>
                        <p className="font-heading text-xs font-semibold text-maroon uppercase">
                          {ap.mode === "VIDEO" ? t("apptMode_VIDEO") : t("apptMode_STORE")} ·{" "}
                          {format.dateTime(ap.date, { dateStyle: "medium" })} ({ap.slot})
                        </p>
                        {ap.interest && <p className="mt-0.5 text-xs text-ink-soft">{ap.interest}</p>}
                      </div>
                      <span className="border border-gold/50 bg-gold-50 px-2 py-0.5 font-heading text-[10px] tracking-[0.12em] text-maroon uppercase">
                        {ap.status}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              {enquiries.length > 0 && (
                <div className="relative mt-6 border-t border-gold/30 pt-4">
                  <h3 className="tracking-royal mb-3 flex items-center gap-2 font-heading text-xs font-semibold text-maroon uppercase">
                    <MessageSquareText className="size-3.5 text-gold-text" aria-hidden />
                    {t("enquiriesTitle")}
                  </h3>
                  <ul className="space-y-2">
                    {enquiries.map((eq) => (
                      <li key={eq.id} className="flex flex-wrap items-center justify-between gap-2 border border-gold/30 bg-ivory px-3 py-2 text-xs">
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-maroon">
                            {eq.product ? pickName(eq.product.translations, locale, eq.product.sku) : eq.type}
                          </p>
                          {eq.message && <p className="mt-0.5 truncate text-ink-soft">{eq.message}</p>}
                        </div>
                        <span className="border border-gold/45 bg-ivory-dark px-2 py-0.5 font-heading text-[10px] text-maroon uppercase">
                          {eq.status}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            {/* Quick Concierge Actions */}
            <div className="grid gap-4 sm:grid-cols-3">
              <LinkButton href="/track" variant="outline" size="md" className="w-full justify-center">
                <Truck className="size-4" aria-hidden />
                {t("trackCta")}
              </LinkButton>
              <LinkButton href="/wishlist" variant="outline" size="md" className="w-full justify-center">
                <Heart className="size-4" aria-hidden />
                {t("wishlistCta")}
              </LinkButton>
              <LinkButton href="/appointment" variant="maroon" size="md" className="w-full justify-center">
                <CalendarHeart className="size-4" aria-hidden />
                {t("appointmentCta")}
              </LinkButton>
            </div>
          </div>

          {/* Right Column: Profile, Security Vault & Interactive Address Book */}
          <div className="space-y-8">
            <section className="relative border border-gold/55 bg-ivory-dark/75 p-5 shadow-[var(--shadow-card)] sm:p-6">
              <div aria-hidden className="pointer-events-none absolute inset-[5px] border border-gold/25" />
              <CornerFlourish className="pointer-events-none absolute -top-px -left-px size-8 text-gold/75" />
              <CornerFlourish className="pointer-events-none absolute -top-px -right-px size-8 rotate-90 text-gold/75" />
              <h2 className="tracking-royal relative mb-4 flex items-center gap-2 font-heading text-xs font-semibold text-maroon uppercase sm:text-sm">
                <Lotus className="h-3.5 shrink-0 text-gold" />
                {t("profile")}
              </h2>
              <div className="relative">
                <ProfileForm
                  name={customer.name ?? ""}
                  email={customer.email ?? ""}
                  gstin={customer.gstin ?? ""}
                  celebrationDate={customer.celebrationDate ? customer.celebrationDate.toISOString().slice(0, 10) : ""}
                  alertsOptIn={customer.alertsOptIn}
                />
              </div>
            </section>

            <SecurityVaultPanel
              lastLoginFormatted={lastLoginFormatted}
              tokenVersion={customer.tokenVersion}
            />

            <section className="relative border border-gold/55 bg-ivory-dark/75 p-5 shadow-[var(--shadow-card)] sm:p-6">
              <div aria-hidden className="pointer-events-none absolute inset-[5px] border border-gold/25" />
              <CornerFlourish className="pointer-events-none absolute -top-px -left-px size-8 text-gold/75" />
              <CornerFlourish className="pointer-events-none absolute -top-px -right-px size-8 rotate-90 text-gold/75" />
              <h2 className="tracking-royal relative mb-4 flex items-center gap-2 font-heading text-xs font-semibold text-maroon uppercase sm:text-sm">
                <MapPin className="size-4 text-gold-text" aria-hidden />
                {t("addresses")}
              </h2>
              <AddressBook
                addresses={addressItems}
                defaultName={customer.name ?? ""}
                defaultPhone={customer.phone ?? ""}
              />
            </section>
          </div>
        </div>
      </>
    </IntlScope>
  );
}
