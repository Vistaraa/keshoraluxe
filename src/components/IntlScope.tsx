import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";

/** Text every page's client components may need (product cards, quick-view, compare, add-to-cart). */
export const BASE_NAMESPACES = ["Common", "Cart", "Shop", "Product", "Stone"];

async function pick(namespaces: string[]) {
  const all = (await getMessages()) as Record<string, unknown>;
  return Object.fromEntries([...new Set([...BASE_NAMESPACES, ...namespaces])].filter((n) => n in all).map((n) => [n, all[n]]));
}

/**
 * Sends only the listed message namespaces to the browser instead of the whole
 * dictionary (~600 strings), keeping each page's download and hydration small.
 */
export async function IntlScope({ namespaces = [], children }: { namespaces?: string[]; children: React.ReactNode }) {
  return <NextIntlClientProvider messages={await pick(namespaces)}>{children}</NextIntlClientProvider>;
}
