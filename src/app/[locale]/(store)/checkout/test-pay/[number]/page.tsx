import { notFound, redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { FlaskConical } from "lucide-react";
import { db } from "@/lib/db";
import { formatINR } from "@/lib/pricing";
import { localePath, requireCustomer } from "@/lib/shop/customer";
import { paymentMode } from "@/lib/shop/razorpay";
import { TestPayButtons } from "./TestPayButtons";

export const dynamic = "force-dynamic";

export default async function TestPayPage({ params }: { params: Promise<{ locale: string; number: string }> }) {
  const { locale, number } = await params;
  setRequestLocale(locale);
  if (paymentMode() !== "test") notFound();
  const customer = await requireCustomer(locale, `/checkout/test-pay/${number}`);
  const order = await db.order.findFirst({ where: { number, userId: customer.id } });
  if (!order) notFound();
  if (order.status !== "PENDING") redirect(localePath(locale, `/account/orders/${number}`));
  const t = await getTranslations("TestPay");

  return (
    <div className="container-royal py-16">
      <div className="mx-auto max-w-md border-2 border-dashed border-gold bg-ivory-dark p-8 text-center">
        <FlaskConical className="mx-auto size-10 text-gold-text" strokeWidth={1.3} aria-hidden />
        <h1 className="mt-3 font-heading text-xl font-semibold tracking-wider text-maroon uppercase">{t("title")}</h1>
        <p className="mt-2 text-sm text-ink-soft">{t("text")}</p>
        <p className="mt-6 font-heading text-3xl font-semibold text-kumkum">{formatINR(Number(order.total))}</p>
        <p className="text-xs text-ink-soft">{order.number}</p>
        <TestPayButtons number={number} labels={{ success: t("success"), failure: t("failure") }} />
      </div>
    </div>
  );
}
