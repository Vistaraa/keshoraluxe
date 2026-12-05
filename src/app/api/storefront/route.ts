import type { NextRequest } from "next/server";
import { jsonNoStore, pickLocale } from "@/lib/api-http";
import { getBanners, getCategories, getCollections, getGstRate, getRates } from "@/lib/catalog";
import { getStoreSettings } from "@/lib/settings";
import { getSiteMedia } from "@/lib/site-media";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const locale = pickLocale(req.nextUrl.searchParams.get("locale"));
  const [store, rates, gstRate, categories, collections, banners, media] = await Promise.all([
    getStoreSettings(),
    getRates(),
    getGstRate(),
    getCategories(locale),
    getCollections(locale),
    getBanners(locale),
    getSiteMedia(),
  ]);

  return jsonNoStore({
    locale,
    store: {
      legalName: store.legalName,
      phone: store.phone,
      whatsapp: store.whatsapp,
      email: store.email,
      address: store.address,
      hours: store.hours,
      mapUrl: store.mapUrl,
      instagram: store.instagram,
      facebook: store.facebook,
      youtube: store.youtube,
      codEnabled: store.codEnabled,
      codLimit: store.codLimit,
      returnDays: store.returnDays,
    },
    rates,
    gstRate,
    categories,
    collections,
    banners,
    media,
  });
}
