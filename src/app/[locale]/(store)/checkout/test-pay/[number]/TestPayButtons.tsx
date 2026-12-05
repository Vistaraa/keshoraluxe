"use client";

import { useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { buttonClass } from "@/components/ui/Button";
import { completeTestPayment } from "@/lib/shop/actions";

export function TestPayButtons({ number, labels }: { number: string; labels: { success: string; failure: string } }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const go = (outcome: "success" | "failure") =>
    start(async () => {
      await completeTestPayment(number, outcome);
      router.replace(`/account/orders/${number}?${outcome === "success" ? "placed=1" : "cancelled=1"}`);
    });
  return (
    <div className="mt-8 grid gap-3">
      <button type="button" disabled={pending} onClick={() => go("success")} className={buttonClass("gold", "lg", "w-full")}>
        {labels.success}
      </button>
      <button type="button" disabled={pending} onClick={() => go("failure")} className={buttonClass("outline", "md", "w-full")}>
        {labels.failure}
      </button>
    </div>
  );
}
