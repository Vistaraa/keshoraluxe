"use client";

import { useFormAction } from "@/components/admin/useFormAction";
import { Loader2 } from "lucide-react";
import { Card, Checkbox, Field, Input, Notice, Select, Textarea, btnCls, type ActionResult } from "@/components/admin/ui";
import { STATE_NAMES } from "@/lib/shop/states";
import type { StoreSettings } from "@/lib/settings";
import { saveSettings } from "./actions";

export function SettingsForm({ store, gstPercent }: { store: StoreSettings; gstPercent: number }) {
  const [state, action, pending] = useFormAction<ActionResult | null>(saveSettings, null);
  const err = (k: string) => (state && !state.ok ? state.fields?.[k] : undefined);
  const f = (name: keyof StoreSettings, label: string, hint?: string, placeholder?: string) => (
    <Field label={label} hint={hint} error={err(name)}>
      <Input name={name} defaultValue={String(store[name] ?? "")} placeholder={placeholder} />
    </Field>
  );

  return (
    <form onSubmit={action} className="space-y-6">
      {state && (state.ok ? <Notice>{state.message}</Notice> : <Notice kind="error">{state.error}</Notice>)}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Contact">
          <div className="space-y-4">
            {f("phone", "Phone", "Shown in the footer", "+91 98765 43210")}
            {f("whatsapp", "WhatsApp number", "Digits with country code — used for every WhatsApp button", "919876543210")}
            {f("email", "Email", undefined, "hello@yourstore.com")}
          </div>
        </Card>
        <Card title="Store">
          <div className="space-y-4">
            <Field label="Address" error={err("address")}>
              <Textarea name="address" defaultValue={store.address} rows={3} />
            </Field>
            <Field label="State" hint="Used for GST on invoices (CGST + SGST in your state, IGST outside)" error={err("state")}>
              <Select name="state" defaultValue={store.state}>
                <option value="">Choose…</option>
                {STATE_NAMES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </Field>
            {f("mapUrl", "Google Maps link", undefined, "https://maps.app.goo.gl/…")}
            {f("hours", "Opening hours", undefined, "Mon – Sat · 10:30 am – 8:30 pm")}
          </div>
        </Card>
        <Card title="Business & tax">
          <div className="space-y-4">
            {f("legalName", "Legal business name", "Used on invoices and the footer")}
            {f("gstin", "GSTIN", undefined, "24ABCDE1234F1Z5")}
            {f("bisLicence", "BIS hallmark licence no.")}
            <Field label="GST % on jewellery" hint="Changing this re-prices every product" error={err("gstPercent")}>
              <Input name="gstPercent" inputMode="decimal" defaultValue={gstPercent} />
            </Field>
          </div>
        </Card>
        <Card title="Cash on delivery">
          <div className="space-y-4">
            <Checkbox name="codEnabled" label="Offer cash on delivery" defaultChecked={store.codEnabled} />
            {f("codLimit", "Maximum order value for COD (₹)", "Orders above this must be paid online")}
          </div>
        </Card>
        <Card title="Storefront Curation">
          <div className="space-y-4">
            {f("bridalCollectionSlug", "Bridal page collection slug", "Collection slug shown on the /bridal page (default: rajwadi-bridal)", "rajwadi-bridal")}
          </div>
        </Card>
        <Card title="Shipping & returns">
          <div className="space-y-4">
            {f("pickupPincode", "Pickup PIN code", "Where parcels leave from — used for delivery estimates")}
            {f("returnDays", "Return window (days after delivery)", "0 turns off online return requests")}
          </div>
        </Card>
        <Card title="Appointments">
          <div className="space-y-4">
            {f("appointmentSlots", "Time slots", "24-hour times separated by commas", "11:00,12:30,14:00,15:30,17:00,18:30")}
            {f("closedWeekdays", "Closed on", "0 = Sunday, 1 = Monday … 6 = Saturday", "0")}
          </div>
        </Card>
        <Card title="Staff alerts">
          <div className="space-y-4">
            {f("alertEmail", "Alert email", "New orders, enquiries and appointments. Empty = store email")}
            {f("alertWhatsapp", "Alert WhatsApp", "Digits with country code. Empty = store WhatsApp")}
          </div>
        </Card>
        <Card title="Social media">
          <div className="space-y-4">
            {f("instagram", "Instagram URL", undefined, "https://instagram.com/…")}
            {f("facebook", "Facebook URL", undefined, "https://facebook.com/…")}
            {f("youtube", "YouTube URL", undefined, "https://youtube.com/…")}
          </div>
        </Card>
      </div>
      <button type="submit" disabled={pending} className={btnCls("primary")}>
        {pending && <Loader2 className="size-4 animate-spin" />} Save settings
      </button>
    </form>
  );
}
