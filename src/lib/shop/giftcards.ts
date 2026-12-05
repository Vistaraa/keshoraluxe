import { randomBytes } from "node:crypto";

export function generateGiftCardCode(): string {
  const part = randomBytes(4).toString("hex").toUpperCase();
  return `KSH-GIFT-${part}`;
}

export function computeGiftCardRedemption(orderTotal: number, availableBalance: number): {
  appliedAmount: number;
  remainingPayable: number;
  remainingBalance: number;
} {
  if (!Number.isFinite(orderTotal) || orderTotal <= 0 || !Number.isFinite(availableBalance) || availableBalance <= 0) {
    return { appliedAmount: 0, remainingPayable: Math.max(0, Math.round(orderTotal)), remainingBalance: Math.max(0, availableBalance) };
  }
  const appliedAmount = Math.round(Math.min(orderTotal, availableBalance) * 100) / 100;
  const remainingPayable = Math.max(0, Math.round((orderTotal - appliedAmount) * 100) / 100);
  const remainingBalance = Math.max(0, Math.round((availableBalance - appliedAmount) * 100) / 100);
  return { appliedAmount, remainingPayable, remainingBalance };
}
