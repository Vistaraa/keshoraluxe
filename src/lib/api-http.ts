import { NextResponse } from "next/server";
import { routing, type Locale } from "@/i18n/routing";

export const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

export function pickLocale(raw: string | null | undefined): Locale {
  return routing.locales.includes(raw as Locale) ? (raw as Locale) : routing.defaultLocale;
}

export function jsonNoStore<T>(data: T, status = 200) {
  return NextResponse.json(data, { status, headers: NO_STORE_HEADERS });
}
