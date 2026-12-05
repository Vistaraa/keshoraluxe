"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin/auth";
import { revalidateStore } from "@/lib/admin/util";
import { db } from "@/lib/db";

export async function setReviewApproval(id: string, isApproved: boolean) {
  await requireAdmin("content");
  await db.review.update({ where: { id }, data: { isApproved } });
  revalidatePath("/admin/reviews");
  revalidateStore();
}

export async function deleteReview(id: string) {
  await requireAdmin("content");
  await db.review.delete({ where: { id } });
  revalidatePath("/admin/reviews");
  revalidateStore();
}
