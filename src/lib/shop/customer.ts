import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { CUSTOMER_COOKIE, CUSTOMER_MAX_AGE, signCustomer, verifyCustomer } from "@/lib/admin/session";

const secure = process.env.NODE_ENV === "production" && !process.env.NEXT_PUBLIC_SITE_URL?.startsWith("http://");

export const getCustomer = cache(async () => {
  const session = await verifyCustomer((await cookies()).get(CUSTOMER_COOKIE)?.value);
  if (!session) return null;
  const user = await db.user.findUnique({
    where: { id: session.id },
    select: {
      id: true,
      phone: true,
      name: true,
      email: true,
      locale: true,
      gstin: true,
      celebrationDate: true,
      alertsOptIn: true,
      tokenVersion: true,
      lastLoginAt: true,
    },
  });
  if (!user || user.tokenVersion !== session.ver) return null;
  return user;
});

export type Customer = NonNullable<Awaited<ReturnType<typeof getCustomer>>>;

export async function startCustomerSession(userId: string, tokenVersion = 0) {
  (await cookies()).set(CUSTOMER_COOKIE, await signCustomer(userId, tokenVersion), {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: CUSTOMER_MAX_AGE,
  });
}

export async function endCustomerSession() {
  (await cookies()).delete(CUSTOMER_COOKIE);
}

/** Locale-aware path, e.g. ("gu", "/cart") → "/gu/cart". */
export function localePath(locale: string, path: string) {
  return locale === "en" ? path : `/${locale}${path}`;
}

/** Only allow redirects to paths on this site. */
export function safeNext(next: string | null | undefined, fallback = "/account") {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/admin") ? next : fallback;
}

export async function requireCustomer(locale: string, next: string): Promise<Customer> {
  const c = await getCustomer();
  if (!c) redirect(localePath(locale, `/login?next=${encodeURIComponent(next)}`));
  return c;
}
