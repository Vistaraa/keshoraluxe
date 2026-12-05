"use server";

import type { ActionResult } from "@/components/admin/ui";
import { assertAdmin, audit } from "@/lib/admin/auth";
import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function revokeCustomerSessions(userId: string): Promise<ActionResult> {
  const admin = await assertAdmin("orders");
  const user = await db.user.findUnique({ where: { id: userId }, select: { id: true, name: true, phone: true } });
  if (!user) return { ok: false, error: "Customer not found" };

  await db.user.update({
    where: { id: userId },
    data: { tokenVersion: { increment: 1 } },
  });
  await audit(admin, "customer.signout_all", "User", userId, { phone: user.phone });
  revalidatePath("/admin/customers");
  return { ok: true, message: `Revoked active sessions for ${user.name || user.phone || "patron"}.` };
}
