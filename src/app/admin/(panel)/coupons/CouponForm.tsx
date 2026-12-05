"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { useFormAction } from "@/components/admin/useFormAction";
import { Checkbox, Field, Input, Notice, Select, btnCls, type ActionResult } from "@/components/admin/ui";
import { deleteCoupon, saveCoupon } from "@/lib/admin/orders";

export interface CouponValues {
  id?: string;
  code: string;
  type: "PERCENT" | "FLAT" | "MAKING_PERCENT";
  value: string;
  minOrder: string;
  maxDiscount: string;
  startsAt: string;
  expiresAt: string;
  usageLimit: string;
  isActive: boolean;
}

export function CouponForm({ initial }: { initial: CouponValues }) {
  const router = useRouter();
  const [state, action, pending] = useFormAction<ActionResult | null>(saveCoupon, null);
  const [removed, setRemoved] = useState<ActionResult | null>(null);
  const [removing, startRemove] = useTransition();
  const [type, setType] = useState(initial.type);
  const err = (k: string) => (state && !state.ok ? state.fields?.[k] : undefined);
  const shown = removed ?? state;

  useEffect(() => {
    if (state?.ok) router.replace(`/admin/coupons?edit=${state.id}&saved=1`);
  }, [state, router]);

  return (
    <form onSubmit={action} className="space-y-4">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      {shown && (shown.ok ? <Notice>{shown.message}</Notice> : <Notice kind="error">{shown.error}</Notice>)}
      <div className="grid grid-cols-2 gap-3">
        <Field label="Code" error={err("code")} hint="Customers type this">
          <Input name="code" defaultValue={initial.code} className="uppercase" />
        </Field>
        <Field label="Type">
          <Select name="type" value={type} onChange={(e) => setType(e.target.value as CouponValues["type"])}>
            <option value="PERCENT">% off order</option>
            <option value="FLAT">₹ off order</option>
            <option value="MAKING_PERCENT">% off making charges</option>
          </Select>
        </Field>
        <Field label={type === "FLAT" ? "Amount (₹)" : "Percent (%)"} error={err("value")}>
          <Input name="value" inputMode="decimal" defaultValue={initial.value} />
        </Field>
        <Field label="Max discount (₹)" hint="Optional cap" error={err("maxDiscount")}>
          <Input name="maxDiscount" inputMode="decimal" defaultValue={initial.maxDiscount} />
        </Field>
        <Field label="Minimum order (₹)" hint="Before tax" error={err("minOrder")}>
          <Input name="minOrder" inputMode="decimal" defaultValue={initial.minOrder} />
        </Field>
        <Field label="Total uses allowed" hint="Empty = unlimited" error={err("usageLimit")}>
          <Input name="usageLimit" inputMode="numeric" defaultValue={initial.usageLimit} />
        </Field>
        <Field label="Starts on" error={err("startsAt")}>
          <Input name="startsAt" type="date" defaultValue={initial.startsAt} />
        </Field>
        <Field label="Ends on" error={err("expiresAt")}>
          <Input name="expiresAt" type="date" defaultValue={initial.expiresAt} />
        </Field>
      </div>
      <Checkbox name="isActive" label="Active" defaultChecked={initial.isActive} />
      <div className="flex justify-between border-t border-line pt-4">
        <button type="submit" disabled={pending} className={btnCls("primary")}>
          {pending && <Loader2 className="size-4 animate-spin" />} {initial.id ? "Save coupon" : "Create coupon"}
        </button>
        {initial.id && (
          <button
            type="button"
            disabled={removing}
            className={btnCls("danger")}
            onClick={() => {
              if (!confirm("Delete this coupon?")) return;
              startRemove(async () => {
                const res = await deleteCoupon(initial.id!);
                setRemoved(res);
                if (res.ok) router.replace("/admin/coupons?deleted=1");
              });
            }}
          >
            <Trash2 className="size-4" /> Delete
          </button>
        )}
      </div>
    </form>
  );
}
