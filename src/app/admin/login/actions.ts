"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { checkCredentials, isLockedOut, startSession } from "@/lib/admin/auth";

export type LoginState = { error?: string };

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const next = String(form.get("next") ?? "");
  if (!email || !password) return { error: "Enter your email and password." };

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const key = `${email}|${ip}`;
  if (await isLockedOut(key)) return { error: "Too many attempts. Please wait 15 minutes and try again." };

  const admin = await checkCredentials(email, password, key);
  if (!admin) return { error: "Email or password is incorrect." };

  await startSession(admin);
  // Only allow redirects back into the admin panel.
  redirect(next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin");
}
