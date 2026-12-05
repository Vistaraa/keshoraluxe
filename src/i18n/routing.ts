import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "gu", "hi"],
  defaultLocale: "en",
  // English lives at "/", Gujarati at "/gu", Hindi at "/hi"
  localePrefix: "as-needed",
});

export type Locale = (typeof routing.locales)[number];

export const LOCALE_LABEL: Record<Locale, string> = {
  en: "English",
  gu: "ગુજરાતી",
  hi: "हिन्दी",
};
