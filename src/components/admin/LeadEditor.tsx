"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Btn, Field, Notice, Select, Textarea, type ActionResult } from "@/components/admin/ui";
import { updateAppointment, updateEnquiry } from "@/lib/admin/leads";

export function LeadEditor({ kind, id, status, note }: { kind: "enquiry" | "appointment"; id: string; status: string; note: string }) {
  const router = useRouter();
  const [v, setV] = useState({ status, note });
  const [res, setRes] = useState<ActionResult | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="space-y-3">
      {res && (res.ok ? <Notice>{res.message}</Notice> : <Notice kind="error">{res.error}</Notice>)}
      <Field label="Status">
        <Select value={v.status} onChange={(e) => setV({ ...v, status: e.target.value })}>
          <option value="NEW">New</option>
          <option value="CONTACTED">Contacted</option>
          <option value="CONVERTED">{kind === "appointment" ? "Visited / done" : "Converted to sale"}</option>
          <option value="CLOSED">{kind === "appointment" ? "Cancelled" : "Closed"}</option>
        </Select>
      </Field>
      <Field label="Internal note">
        <Textarea rows={3} value={v.note} onChange={(e) => setV({ ...v, note: e.target.value })} />
      </Field>
      <Btn
        disabled={pending}
        onClick={() =>
          start(async () => {
            const fn = kind === "enquiry" ? updateEnquiry : updateAppointment;
            setRes(await fn(id, v.status as "NEW", v.note));
            router.refresh();
          })
        }
      >
        {pending && <Loader2 className="size-4 animate-spin" />} Save
      </Btn>
    </div>
  );
}
