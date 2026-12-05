"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import type { OrderStatus } from "@prisma/client";
import { Btn, Notice, Textarea, type ActionResult } from "@/components/admin/ui";
import { saveOrderNote, setOrderStatus } from "@/lib/admin/orders";

const LABEL: Partial<Record<OrderStatus, string>> = {
  PACKED: "Mark packed",
  SHIPPED: "Mark shipped",
  DELIVERED: "Mark delivered",
  CANCELLED: "Cancel order",
  RETURN_REQUESTED: "Return requested",
  RETURNED: "Mark returned",
  REFUNDED: "Mark refunded",
};

export function StatusButtons({ orderId, next }: { orderId: string; next: OrderStatus[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);
  return (
    <div className="space-y-3">
      {result && (result.ok ? <Notice>{result.message}</Notice> : <Notice kind="error">{result.error}</Notice>)}
      {next.length === 0 ? (
        <p className="text-sm text-ink-soft">Use the panel below for the next step.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {next.map((s) => (
            <Btn
              key={s}
              variant={s === "CANCELLED" ? "danger" : "primary"}
              disabled={pending}
              onClick={() => {
                if (s === "CANCELLED" && !confirm("Cancel this order? Stock will be put back.")) return;
                start(async () => {
                  setResult(await setOrderStatus(orderId, s));
                  router.refresh();
                });
              }}
            >
              {pending && <Loader2 className="size-4 animate-spin" />} {LABEL[s] ?? s}
            </Btn>
          ))}
        </div>
      )}
    </div>
  );
}

export function NoteEditor({ orderId, initial }: { orderId: string; initial: string }) {
  const [note, setNote] = useState(initial);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="space-y-2">
      <Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Internal note (customer can't see this)" />
      <div className="flex items-center gap-3">
        <Btn variant="outline" disabled={pending} onClick={() => start(async () => setMsg((await saveOrderNote(orderId, note)).ok ? "Saved" : "Error"))}>
          Save note
        </Btn>
        {msg && <span className="text-sm text-emerald">{msg}</span>}
      </div>
    </div>
  );
}
