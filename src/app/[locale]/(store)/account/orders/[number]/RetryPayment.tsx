"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { buttonClass } from "@/components/ui/Button";
import { openRazorpay } from "@/components/shop/razorpay-client";
import { retryPayment, verifyRazorpayPayment } from "@/lib/shop/actions";

export function RetryPayment({ number, phone }: { number: string; phone: string }) {
  const t = useTranslations("Order");
  const tc = useTranslations("Checkout");
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            const res = await retryPayment(number);
            if (!res.ok) return setError(tc(res.error === "notFound" ? "err_login" : `err_${res.error}`));
            if (res.next.kind === "done") return router.refresh();
            if (res.next.kind === "test") return router.push(`/checkout/test-pay/${number}`);
            const next = res.next;
            const opened = await openRazorpay({
              keyId: next.keyId,
              razorpayOrderId: next.razorpayOrderId,
              amount: next.amount,
              orderNumber: number,
              prefill: { contact: phone },
              onPaid: (r) =>
                start(async () => {
                  await verifyRazorpayPayment(number, r.razorpay_order_id, r.razorpay_payment_id, r.razorpay_signature);
                  router.replace(`/account/orders/${number}?placed=1`);
                  router.refresh();
                }),
              onDismiss: () => {},
            });
            if (!opened) setError(tc("err_paymentFailed"));
          })
        }
        className={buttonClass("gold", "md")}
      >
        {pending && <Loader2 className="size-4 animate-spin" />} {t("payNow")}
      </button>
      {error && <p className="mt-2 text-sm text-kumkum">{error}</p>}
    </div>
  );
}
