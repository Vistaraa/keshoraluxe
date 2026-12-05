"use server";

import type { LeadStatus } from "@prisma/client";
import type { ActionResult } from "@/components/admin/ui";
import { assertAdmin, audit } from "@/lib/admin/auth";
import { db } from "@/lib/db";

const STATUSES: LeadStatus[] = ["NEW", "CONTACTED", "CONVERTED", "CLOSED"];

export async function updateEnquiry(id: string, status: LeadStatus, adminNote: string): Promise<ActionResult> {
  const admin = await assertAdmin("leads");
  if (!STATUSES.includes(status)) return { ok: false, error: "Invalid status" };
  await db.enquiry.update({ where: { id }, data: { status, adminNote: adminNote.slice(0, 1000) || null } });
  await audit(admin, "enquiry.update", "Enquiry", id, { status });
  return { ok: true, message: "Saved." };
}

export async function updateAppointment(id: string, status: LeadStatus, adminNote: string): Promise<ActionResult> {
  const admin = await assertAdmin("leads");
  if (!STATUSES.includes(status)) return { ok: false, error: "Invalid status" };
  await db.appointment.update({ where: { id }, data: { status, adminNote: adminNote.slice(0, 1000) || null } });
  await audit(admin, "appointment.update", "Appointment", id, { status });
  return { ok: true, message: "Saved." };
}
