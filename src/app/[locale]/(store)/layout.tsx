import { Footer } from "@/components/store/Footer";
import { Header } from "@/components/store/Header";
import { MobileBottomNav, WhatsAppFloat } from "@/components/store/FloatingBits";
import { CartDrawer } from "@/components/store/CartDrawer";
import { CompareTray } from "@/components/store/CompareTray";
import { RateTicker } from "@/components/store/RateTicker";
import { getRates } from "@/lib/catalog";
import { Toaster } from "@/components/shop/Toaster";
import { RevealObserver } from "@/components/store/RevealObserver";
import { PalaceDoors } from "@/components/store/PalaceDoors";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { PALACE_DOORS_SCRIPT } from "@/lib/palace-doors";
import { getTranslations } from "next-intl/server";

// Revalidate every 5 min as a safety net; Admin mutations call revalidateStore() immediately.
export const revalidate = 300;

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations("Common");
  return (
    <MotionProvider>
      {/* decides before first paint whether the palace doors show on this load */}
      <script dangerouslySetInnerHTML={{ __html: PALACE_DOORS_SCRIPT }} />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[120] focus:border focus:border-gold focus:bg-maroon focus:px-4 focus:py-2.5 focus:font-heading focus:text-xs focus:tracking-[0.14em] focus:text-gold-100 focus:uppercase focus:shadow-lg"
      >
        {t("skipToContent")}
      </a>
      <PalaceDoors
        welcome={t("doorWelcome")}
        storeWelcome={t("doorStoreWelcome")}
        knock={t("doorKnock")}
        knockHint={t("doorKnockHint")}
        enter={t("doorEnter")}
      />
      <RateTicker rates={await getRates()} />
      <Header />
      <main id="main-content" tabIndex={-1} className="flex flex-1 flex-col pb-20 outline-none lg:pb-0">
        {children}
      </main>
      <Footer />
      <WhatsAppFloat />
      <MobileBottomNav />
      <CartDrawer />
      <CompareTray />
      <Toaster />
      <RevealObserver />
    </MotionProvider>
  );
}
