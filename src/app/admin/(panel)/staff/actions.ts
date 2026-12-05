"use server";

import { z } from "zod";
import type { ActionResult } from "@/components/admin/ui";
import { assertAdmin, audit, hashPassword, MIN_PASSWORD } from "@/lib/admin/auth";
import { firstIssue } from "@/lib/admin/util";
import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";

const role = z.enum(["OWNER", "MANAGER", "STAFF"]);
const password = z.string().min(MIN_PASSWORD, `Password must be at least ${MIN_PASSWORD} characters`).max(200);

export async function createStaff(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const admin = await assertAdmin("staff");
  const parsed = z
    .object({ name: z.string().trim().min(2, "Name is required").max(80), email: z.email("Enter a valid email"), role, password })
    .safeParse({
      name: String(form.get("name") ?? ""),
      email: String(form.get("email") ?? "").trim().toLowerCase(),
      role: String(form.get("role") ?? ""),
      password: String(form.get("password") ?? ""),
    });
  if (!parsed.success) return { ok: false, ...firstIssue(parsed.error) };
  const s = parsed.data;
  if (await db.adminUser.findUnique({ where: { email: s.email } })) return { ok: false, error: "This email already has an account", fields: { email: "Already exists" } };

  const created = await db.adminUser.create({ data: { name: s.name, email: s.email, role: s.role, passwordHash: await hashPassword(s.password) } });
  await audit(admin, "staff.create", "AdminUser", created.id, { email: s.email, role: s.role });
  revalidatePath("/admin/staff");
  return { ok: true, message: `${s.name} can now sign in with ${s.email}.` };
}

/** Change role / active state, or set a new password. Owners can't lock themselves out. */
export async function updateStaff(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const admin = await assertAdmin("staff");
  const id = String(form.get("id") ?? "");
  const target = await db.adminUser.findUnique({ where: { id } });
  if (!target) return { ok: false, error: "User not found" };

  const newRole = role.safeParse(String(form.get("role") ?? target.role));
  if (!newRole.success) return { ok: false, error: "Invalid role" };
  const isActive = form.get("isActive") === "on";
  const newPassword = String(form.get("password") ?? "");

  if (id === admin.id && (newRole.data !== "OWNER" || !isActive)) {
    return { ok: false, error: "You can't remove your own owner access or deactivate yourself." };
  }
  if (target.role === "OWNER" && (newRole.data !== "OWNER" || !isActive)) {
    const owners = await db.adminUser.count({ where: { role: "OWNER", isActive: true } });
    if (owners <= 1) return { ok: false, error: "There must always be at least one active owner." };
  }
  let passwordHash: string | undefined;
  if (newPassword) {
    const p = password.safeParse(newPassword);
    if (!p.success) return { ok: false, ...firstIssue(p.error) };
    passwordHash = await hashPassword(newPassword);
  }

  // Sign the user out everywhere when their password, role or access changes.
  const signOut = !!passwordHash || !isActive || newRole.data !== target.role;
  await db.adminUser.update({
    where: { id },
    data: { role: newRole.data, isActive, ...(passwordHash && { passwordHash }), ...(signOut && { tokenVersion: { increment: 1 } }) },
  });
  await audit(admin, "staff.update", "AdminUser", id, { role: newRole.data, isActive, passwordChanged: !!passwordHash });
  revalidatePath("/admin/staff");
  return { ok: true, message: `${target.name} updated.${passwordHash ? " New password set." : ""}` };
}

export async function forceSignOutStaff(id: string): Promise<ActionResult> {
  const admin = await assertAdmin("staff");
  const target = await db.adminUser.findUnique({ where: { id }, select: { id: true, name: true } });
  if (!target) return { ok: false, error: "User not found" };
  await db.adminUser.update({ where: { id }, data: { tokenVersion: { increment: 1 } } });
  await audit(admin, "staff.signout_all", "AdminUser", id, {});
  revalidatePath("/admin/staff");
  return { ok: true, message: `Ended all active sessions for ${target.name}.` };
}
