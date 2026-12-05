"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Loader2, Truck } from "lucide-react";
import { Btn, Field, Input, Notice, Textarea, type ActionResult } from "@/components/admin/ui";
import { bookShipment, refund, setOrderStatus, shipOrder } from "@/lib/admin/orders";

interface Props {
  orderId: string;
  status: string;
  shipment: { courier: string | null; awb: string | null; trackingUrl: string | null; labelUrl: string | null; status: string | null } | null;
  shiprocket: boolean;
  returnReason: string | null;
  refundable: { amount: string; online: boolean } | null;
}

export function FulfilmentPanel({ orderId, status, shipment, shiprocket, returnReason, refundable }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);
  const [manual, setManual] = useState({ courier: "", awb: "", trackingUrl: "" });
  const [parcel, setParcel] = useState({ weight: "0.5", l: "15", b: "12", h: "8" });
  const [rejectNote, setRejectNote] = useState("");
  const [refundNote, setRefundNote] = useState("");
  const run = (fn: () => Promise<ActionResult>) =>
    start(async () => {
      setResult(await fn());
      router.refresh();
    });

  const canShip = ["PAID", "CONFIRMED", "PACKED"].includes(status);

  return (
    <div className="space-y-5">
      {result && (result.ok ? <Notice>{result.message}</Notice> : <Notice kind="error">{result.error}</Notice>)}

      {shipment?.awb && (
        <div className="rounded-md bg-ivory p-4 text-sm">
          <p className="flex items-center gap-2 font-semibold text-maroon">
            <Truck className="size-4" /> {shipment.courier} · AWB {shipment.awb}
          </p>
          {shipment.status && <p className="mt-1 text-ink-soft">{shipment.status}</p>}
          <div className="mt-2 flex flex-wrap gap-4">
            {shipment.trackingUrl && (
              <a href={shipment.trackingUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-maroon hover:underline">
                Tracking <ExternalLink className="size-3.5" />
              </a>
            )}
            {shipment.labelUrl && (
              <a href={shipment.labelUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-maroon hover:underline">
                Shipping label <ExternalLink className="size-3.5" />
              </a>
            )}
          </div>
          {status === "PACKED" && (
            <Btn className="mt-3" disabled={pending} onClick={() => run(() => setOrderStatus(orderId, "SHIPPED"))}>
              {pending && <Loader2 className="size-4 animate-spin" />} Mark shipped (picked up)
            </Btn>
          )}
        </div>
      )}

      {canShip && !shipment?.awb && (
        <>
          {shiprocket && (
            <div className="space-y-3 rounded-md border border-line p-4">
              <p className="text-sm font-semibold text-maroon">Book with Shiprocket</p>
              <div className="grid grid-cols-4 gap-2">
                <Field label="Weight kg">
                  <Input value={parcel.weight} onChange={(e) => setParcel({ ...parcel, weight: e.target.value })} inputMode="decimal" />
                </Field>
                <Field label="L cm">
                  <Input value={parcel.l} onChange={(e) => setParcel({ ...parcel, l: e.target.value })} inputMode="decimal" />
                </Field>
                <Field label="B cm">
                  <Input value={parcel.b} onChange={(e) => setParcel({ ...parcel, b: e.target.value })} inputMode="decimal" />
                </Field>
                <Field label="H cm">
                  <Input value={parcel.h} onChange={(e) => setParcel({ ...parcel, h: e.target.value })} inputMode="decimal" />
                </Field>
              </div>
              <Btn disabled={pending} onClick={() => run(() => bookShipment(orderId, Number(parcel.weight), Number(parcel.l), Number(parcel.b), Number(parcel.h)))}>
                {pending && <Loader2 className="size-4 animate-spin" />} Book courier & pickup
              </Btn>
            </div>
          )}
          <div className="space-y-3 rounded-md border border-line p-4">
            <p className="text-sm font-semibold text-maroon">{shiprocket ? "Or enter shipping details yourself" : "Shipping details"}</p>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Courier">
                <Input value={manual.courier} onChange={(e) => setManual({ ...manual, courier: e.target.value })} placeholder="e.g. BlueDart" />
              </Field>
              <Field label="Tracking (AWB) no.">
                <Input value={manual.awb} onChange={(e) => setManual({ ...manual, awb: e.target.value })} />
              </Field>
            </div>
            <Field label="Tracking link (optional)">
              <Input value={manual.trackingUrl} onChange={(e) => setManual({ ...manual, trackingUrl: e.target.value })} placeholder="https://…" />
            </Field>
            <Btn disabled={pending} onClick={() => run(() => shipOrder(orderId, manual.courier, manual.awb, manual.trackingUrl))}>
              {pending && <Loader2 className="size-4 animate-spin" />} Save & mark shipped
            </Btn>
          </div>
        </>
      )}

      {status === "RETURN_REQUESTED" && (
        <div className="space-y-3 rounded-md border border-gold bg-gold-50 p-4">
          <p className="text-sm font-semibold text-gold-800">Return requested</p>
          {returnReason && <p className="text-sm">Reason: {returnReason}</p>}
          <div className="flex flex-wrap gap-2">
            <Btn disabled={pending} onClick={() => run(() => setOrderStatus(orderId, "RETURNED", "Return received"))}>
              Item received — accept return
            </Btn>
          </div>
          <Textarea rows={2} value={rejectNote} onChange={(e) => setRejectNote(e.target.value)} placeholder="Reason for rejecting (sent to the customer)" />
          <Btn variant="danger" disabled={pending || rejectNote.trim().length < 5} onClick={() => run(() => setOrderStatus(orderId, "DELIVERED", rejectNote.trim()))}>
            Reject return
          </Btn>
        </div>
      )}

      {refundable && (
        <div className="space-y-3 rounded-md border border-line p-4">
          <p className="text-sm font-semibold text-maroon">Refund {refundable.amount}</p>
          <p className="text-xs text-ink-soft">
            {refundable.online
              ? "Paid online: refunds the original payment through Razorpay. To record a refund you made another way, type a note instead."
              : "Cash on delivery: pay the customer back (bank/UPI) and note the reference here."}
          </p>
          <Input value={refundNote} onChange={(e) => setRefundNote(e.target.value)} placeholder={refundable.online ? "Optional: manual refund reference" : "UPI / bank reference"} />
          <Btn
            disabled={pending || (!refundable.online && refundNote.trim().length < 3)}
            onClick={() => {
              if (!confirm(`Refund ${refundable.amount}?`)) return;
              run(() => refund(orderId, refundNote));
            }}
          >
            {pending && <Loader2 className="size-4 animate-spin" />} {refundable.online && !refundNote ? "Refund via Razorpay" : "Record refund"}
          </Btn>
        </div>
      )}
    </div>
  );
}
