import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { SESSION_COOKIE, SESSION_MAX_AGE, signSession, verifySession, type AdminRole } from "./session";

// ─── Permissions ───────────────────────────────────────────────────────

export type Permission =
  | "dashboard"
  | "rates"
  | "products"
  | "products.delete"
  | "catalog" // categories & collections
  | "content" // banners & testimonials
  | "settings"
  | "staff"
  | "orders"
  | "leads"
  | "coupons";

const ROLE_PERMISSIONS: Record<AdminRole, Permission[]> = {
  OWNER: ["dashboard", "orders", "leads", "rates", "products", "products.delete", "catalog", "content", "coupons", "settings", "staff"],
  MANAGER: ["dashboard", "orders", "leads", "rates", "products", "products.delete", "catalog", "content", "coupons", "settings"],
  STAFF: ["dashboard", "orders", "leads", "rates", "products"],
};

export function can(role: AdminRole, permission: Permission) {
  return ROLE_PERMISSIONS[role].includes(permission);
}

// ─── Passwords ─────────────────────────────────────────────────────────

export const MIN_PASSWORD = 10;

export function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

// A real hash to compare against when the email is unknown, so timing doesn't reveal which emails exist.
const DUMMY_HASH = "$2b$12$mfX1NLJvg627W87E4dUrR.yaLDIK.WTYBTghDwKYmHYU4CnzRqYDS";

// Brute-force guard stored in the database, so it holds across restarts and server instances:
// 5 failures per email+IP in 15 minutes locks that pair out.
const WINDOW = 15 * 60 * 1000;
const MAX_FAILURES = 5;

export async function isLockedOut(key: string) {
  const n = await db.authAttempt.count({ where: { key, createdAt: { gte: new Date(Date.now() - WINDOW) } } });
  return n >= MAX_FAILURES;
}

async function recordFailure(key: string) {
  await db.authAttempt.create({ data: { key } });
  // Housekeeping: drop attempts older than a day.
  await db.authAttempt.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 24 * 60 * 60 * 1000) } } });
}

/** Returns the admin on success, null on bad credentials. */
export async function checkCredentials(email: string, password: string, key: string) {
  const admin = await db.adminUser.findUnique({ where: { email: email.toLowerCase().trim() } });
  const ok = await bcrypt.compare(password, admin?.passwordHash ?? DUMMY_HASH);
  if (!admin || !ok || !admin.isActive) {
    await recordFailure(key);
    return null;
  }
  await db.authAttempt.deleteMany({ where: { key } });
  return admin;
}

// ─── Sessions ──────────────────────────────────────────────────────────

export async function startSession(admin: { id: string; role: AdminRole; name: string; tokenVersion: number }) {
  const token = await signSession({ sub: admin.id, role: admin.role, name: admin.name, ver: admin.tokenVersion });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" && !process.env.NEXT_PUBLIC_SITE_URL?.startsWith("http://"),
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  await db.adminUser.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/**
 * The signed-in admin, re-checked against the database on every request
 * so deactivating a user or changing their role takes effect immediately.
 */
export const getAdmin = cache(async () => {
  const session = await verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) return null;
  const admin = await db.adminUser.findUnique({
    where: { id: session.sub },
    select: { id: true, name: true, email: true, role: true, isActive: true, tokenVersion: true },
  });
  // A password change or deactivation bumps tokenVersion, invalidating older sessions.
  return admin?.isActive && admin.tokenVersion === session.ver ? admin : null;
});

export type Admin = NonNullable<Awaited<ReturnType<typeof getAdmin>>>;

/** For pages: redirects to login, or to the dashboard when the role lacks permission. */
export async function requireAdmin(permission: Permission = "dashboard"): Promise<Admin> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  if (!can(admin.role, permission)) redirect("/admin?denied=1");
  return admin;
}

export class ForbiddenError extends Error {}

/** For server actions and API routes: throws instead of redirecting. */
export async function assertAdmin(permission: Permission): Promise<Admin> {
  const admin = await getAdmin();
  if (!admin || !can(admin.role, permission)) throw new ForbiddenError("Not allowed");
  return admin;
}

// ─── Audit log ─────────────────────────────────────────────────────────

export async function audit(
  admin: Admin,
  action: string,
  entity: string,
  entityId?: string | null,
  diff?: Prisma.InputJsonValue,
) {
  await db.auditLog.create({ data: { adminId: admin.id, action, entity, entityId: entityId ?? null, diff } });
}
