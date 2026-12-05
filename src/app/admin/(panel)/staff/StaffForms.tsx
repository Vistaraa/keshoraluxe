"use client";

import { useFormAction } from "@/components/admin/useFormAction";
import { useEffect, useRef, useState, useTransition } from "react";
import { KeyRound, Loader2 } from "lucide-react";
import { Checkbox, Field, Input, Notice, Select, btnCls, type ActionResult } from "@/components/admin/ui";
import { createStaff, forceSignOutStaff, updateStaff } from "./actions";

const ROLES = (
  <>
    <option value="STAFF">Staff — rates & products</option>
    <option value="MANAGER">Manager — everything except staff</option>
    <option value="OWNER">Owner — full access</option>
  </>
);

export function CreateStaffForm() {
  const [state, action, pending] = useFormAction<ActionResult | null>(createStaff, null);
  const err = (k: string) => (state && !state.ok ? state.fields?.[k] : undefined);
  const form = useRef<HTMLFormElement>(null);
  // Clear the form only after a successful create.
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);
  return (
    <form ref={form} onSubmit={action} className="space-y-4">
      {state && (state.ok ? <Notice>{state.message}</Notice> : <Notice kind="error">{state.error}</Notice>)}
      <Field label="Name" error={err("name")}>
        <Input name="name" required />
      </Field>
      <Field label="Email" error={err("email")}>
        <Input name="email" type="email" required autoComplete="off" />
      </Field>
      <Field label="Role">
        <Select name="role" defaultValue="STAFF">
          {ROLES}
        </Select>
      </Field>
      <Field label="Temporary password" hint="At least 10 characters. Share it privately." error={err("password")}>
        <Input name="password" type="text" required minLength={10} autoComplete="new-password" />
      </Field>
      <button type="submit" disabled={pending} className={btnCls("primary")}>
        {pending && <Loader2 className="size-4 animate-spin" />} Add staff member
      </button>
    </form>
  );
}

export function EditStaffForm({ user }: { user: { id: string; role: string; isActive: boolean } }) {
  const [state, action, pending] = useFormAction<ActionResult | null>(updateStaff, null);
  const [signOutMsg, setSignOutMsg] = useState<string | null>(null);
  const [signingOut, startSignOut] = useTransition();

  return (
    <form onSubmit={action} className="space-y-3">
      <input type="hidden" name="id" value={user.id} />
      {state && (state.ok ? <Notice>{state.message}</Notice> : <Notice kind="error">{state.error}</Notice>)}
      {signOutMsg && <Notice>{signOutMsg}</Notice>}
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <Field label="Role">
          <Select name="role" defaultValue={user.role}>
            {ROLES}
          </Select>
        </Field>
        <Field label="New password (optional)">
          <Input name="password" type="text" minLength={10} autoComplete="new-password" placeholder="leave empty to keep" />
        </Field>
        <div className="pb-2">
          <Checkbox name="isActive" label="Active" defaultChecked={user.isActive} />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" disabled={pending} className={btnCls("outline", "btn-rajshahi--sm min-h-9 px-3.5 text-[11px] sm:min-h-9")}>
          {pending && <Loader2 className="size-3.5 animate-spin" />} Update
        </button>
        <button
          type="button"
          disabled={signingOut}
          onClick={() => {
            setSignOutMsg(null);
            startSignOut(async () => {
              const res = await forceSignOutStaff(user.id);
              if (res.ok && res.message) setSignOutMsg(res.message);
            });
          }}
          className={btnCls("danger", "min-h-9 px-3 text-[11px] sm:min-h-9")}
        >
          {signingOut ? <Loader2 className="size-3.5 animate-spin" /> : <KeyRound className="size-3.5" />} End Sessions
        </button>
      </div>
    </form>
  );
}
