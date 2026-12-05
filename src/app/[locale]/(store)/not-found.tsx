import { getTranslations } from "next-intl/server";
import { Mandala } from "@/components/royal";
import { LinkButton } from "@/components/ui/Button";

export default async function NotFound() {
  const t = await getTranslations("NotFound");
  return (
    <section className="container-royal relative flex min-h-[60vh] flex-col items-center justify-center overflow-hidden py-20 text-center">
      <Mandala spin className="absolute size-[28rem] text-gold/15" />
      <p className="text-gold-metal relative font-heading text-7xl font-semibold">404</p>
      <h1 className="tracking-royal relative mt-4 font-heading text-2xl font-semibold text-maroon uppercase sm:text-3xl">
        {t("title")}
      </h1>
      <p className="relative mt-3 max-w-md text-ink-soft">{t("text")}</p>
      <LinkButton href="/" className="relative mt-8">
        {t("cta")}
      </LinkButton>
    </section>
  );
}
