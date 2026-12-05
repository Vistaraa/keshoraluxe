"use server";

import { redirect } from "next/navigation";
import { endSession } from "./auth";

export async function logout() {
  await endSession();
  redirect("/admin/login");
}
