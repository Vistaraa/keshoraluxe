import type { OrderStatus } from "@prisma/client";

export function statusTone(s: OrderStatus) {
  if (s === "PAID" || s === "CONFIRMED") return "gold" as const;
  if (s === "DELIVERED" || s === "SHIPPED" || s === "PACKED") return "green" as const;
  if (s === "CANCELLED" || s === "REFUNDED" || s === "RETURNED") return "red" as const;
  return "neutral" as const;
}
