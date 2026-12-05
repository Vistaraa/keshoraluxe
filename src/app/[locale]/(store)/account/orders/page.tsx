import { redirect } from "next/navigation";
import { localePath } from "@/lib/shop/customer";

export const dynamic = "force-dynamic";

// Orders are listed on the account page.
export default async function OrdersIndex({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  redirect(localePath(locale, "/account"));
}
