/**
 * Signed session tokens (JWT in an HttpOnly cookie) for admins and customers.
 * Each kind has its own cookie and audience, so a customer token can never
 * pass as an admin one. Kept free of Node-only imports so the middleware
 * (edge runtime) can verify admin sessions.
 */
// Import only the JWS parts of jose (the main entry also pulls in JWE compression, which the edge runtime warns about).
import { SignJWT } from "jose/jwt/sign";
import { jwtVerify } from "jose/jwt/verify";

export const SESSION_COOKIE = "kl_admin";
export const SESSION_MAX_AGE = 60 * 60 * 12; // 12 hours

export const CUSTOMER_COOKIE = "kl_customer";
export const CUSTOMER_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export type AdminRole = "OWNER" | "MANAGER" | "STAFF";

export interface SessionPayload {
  sub: string;
  role: AdminRole;
  name: string;
  /** Must match AdminUser.tokenVersion — bumping it signs out every session of that user. */
  ver: number;
}

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("AUTH_SECRET must be set (at least 32 characters)");
  return new TextEncoder().encode(s);
}

export async function signSession(p: SessionPayload): Promise<string> {
  return new SignJWT({ role: p.role, name: p.name, ver: p.ver })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(p.sub)
    .setAudience("admin")
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(secret());
}

export async function verifySession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"], audience: "admin" });
    if (!payload.sub || typeof payload.role !== "string") return null;
    return { sub: payload.sub, role: payload.role as AdminRole, name: String(payload.name ?? ""), ver: Number(payload.ver ?? -1) };
  } catch {
    return null;
  }
}

export interface CustomerSessionPayload {
  id: string;
  /** Must match User.tokenVersion — bumping it signs out every customer session across all devices. */
  ver: number;
}

export async function signCustomer(userId: string, ver = 0): Promise<string> {
  return new SignJWT({ ver })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setAudience("customer")
    .setIssuedAt()
    .setExpirationTime(`${CUSTOMER_MAX_AGE}s`)
    .sign(secret());
}

export async function verifyCustomer(token: string | undefined): Promise<CustomerSessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"], audience: "customer" });
    if (!payload.sub) return null;
    const ver = typeof payload.ver === "number" && Number.isFinite(payload.ver) ? payload.ver : 0;
    return { id: payload.sub, ver };
  } catch {
    return null;
  }
}
