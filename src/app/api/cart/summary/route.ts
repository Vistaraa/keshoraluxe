import { NextRequest, NextResponse } from "next/server";
import { pickLocale } from "@/lib/api-http";
import { findCart, getCartView } from "@/lib/shop/cart";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const full = req.nextUrl.searchParams.get("full") === "1";
  if (full) {
    const locale = pickLocale(req.nextUrl.searchParams.get("locale"));
    const cart = await getCartView(locale);
    return NextResponse.json(cart, { headers: { "Cache-Control": "no-store" } });
  }
  const cart = await findCart();
  const count = cart?.items.reduce((s, i) => s + i.quantity, 0) ?? 0;
  return NextResponse.json({ count }, { headers: { "Cache-Control": "no-store" } });
}
