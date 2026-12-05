"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import {
  Check,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LogOut,
  Pencil,
  Plus,
  ShieldCheck,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { CornerFlourish, Lotus } from "@/components/royal";
import { buttonClass } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { FOCUS_RING, STORE_FIELD } from "@/lib/design-tokens";
import { emitCart } from "@/components/shop/events";
import { STATE_NAMES } from "@/lib/shop/states";
import {
  deleteAddress,
  logoutAllCustomerDevices,
  logoutCustomer,
  saveCustomerAddress,
  setDefaultAddress,
  updateProfile,
} from "@/lib/shop/actions";
import { cn } from "@/lib/cn";

const field = STORE_FIELD;

export interface AccountAddressItem {
  id: string;
  name: string;
  phone: string;
  maskedPhone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  pincode: string;
  gstin: string | null;
  isDefault: boolean;
}

export function MaskedPhonePill({ masked, full }: { masked: string; full: string }) {
  const t = useTranslations("Account");
  const [reveal, setReveal] = useState(false);

  return (
    <div className="mt-2 inline-flex flex-wrap items-center gap-2.5 border border-gold/45 bg-maroon-950/65 px-3 py-1.5 text-xs text-gold-100 backdrop-blur-xs">
      <span className="inline-flex items-center gap-1.5 font-medium text-emerald-300">
        <ShieldCheck className="size-3.5 text-gold-300" aria-hidden />
        {t("verifiedPhone")}
      </span>
      <span aria-hidden className="h-3 w-px bg-gold/35" />
      <span className="font-mono tracking-wider text-gold-100 tabular-nums">{reveal ? full : masked}</span>
      <button
        type="button"
        onClick={() => setReveal((r) => !r)}
        aria-pressed={reveal}
        aria-label={reveal ? t("hideNumber") : t("showNumber")}
        className={cn(
          "inline-flex items-center gap-1 rounded-none border border-gold/35 px-2 py-0.5 text-[11px] text-gold-200 transition hover:border-gold hover:text-gold-100",
          FOCUS_RING,
        )}
      >
        {reveal ? <EyeOff className="size-3" aria-hidden /> : <Eye className="size-3" aria-hidden />}
        <span>{reveal ? t("hideNumber") : t("showNumber")}</span>
      </button>
    </div>
  );
}

export function ProfileForm({
  name,
  email,
  gstin,
  celebrationDate,
  alertsOptIn,
}: {
  name: string;
  email: string;
  gstin: string;
  celebrationDate: string;
  alertsOptIn: boolean;
}) {
  const t = useTranslations("Account");
  const router = useRouter();
  const [v, setV] = useState({ name, email, gstin, celebrationDate, alertsOptIn });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setMsg(null);
        start(async () => {
          const res = await updateProfile({
            name: v.name,
            email: v.email,
            gstin: v.gstin,
            celebrationDate: v.celebrationDate,
            alertsOptIn: v.alertsOptIn,
          });
          if (res.ok) {
            setMsg({ ok: true, text: t("saved") });
            router.refresh();
          } else {
            const errorText =
              res.error === "emailTaken"
                ? t("emailTaken")
                : res.error === "badGstin"
                  ? t("badGstin")
                  : t("addressInvalid");
            setMsg({ ok: false, text: errorText });
          }
        });
      }}
      className="space-y-4"
    >
      <FormField label={t("name")} required>
        {({ id, invalid, describedBy }) => (
          <input
            id={id}
            className={field}
            value={v.name}
            onChange={(e) => setV({ ...v, name: e.target.value })}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            required
            minLength={2}
          />
        )}
      </FormField>
      <FormField label={t("email")}>
        {({ id, invalid, describedBy }) => (
          <input
            id={id}
            className={field}
            type="email"
            value={v.email}
            onChange={(e) => setV({ ...v, email: e.target.value })}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
          />
        )}
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label={t("gstin")} hint={t("gstinHint")}>
          {({ id, invalid, describedBy }) => (
            <input
              id={id}
              className={cn(field, "font-mono uppercase")}
              maxLength={15}
              placeholder="22AAAAA0000A1Z5"
              value={v.gstin}
              onChange={(e) => setV({ ...v, gstin: e.target.value.toUpperCase() })}
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            />
          )}
        </FormField>
        <FormField label={t("celebrationDate")}>
          {({ id, invalid, describedBy }) => (
            <input
              id={id}
              className={field}
              type="date"
              value={v.celebrationDate}
              onChange={(e) => setV({ ...v, celebrationDate: e.target.value })}
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            />
          )}
        </FormField>
      </div>
      <label className="flex cursor-pointer items-start gap-2.5 border border-gold/30 bg-ivory/75 px-3 py-2.5 text-xs leading-relaxed text-ink-soft">
        <input
          type="checkbox"
          checked={v.alertsOptIn}
          onChange={(e) => setV({ ...v, alertsOptIn: e.target.checked })}
          className="mt-0.5 size-4 accent-maroon"
        />
        <span>{t("alertsOptIn")}</span>
      </label>
      <div className="flex flex-wrap items-center gap-4 pt-1">
        <button type="submit" disabled={pending} className={buttonClass("maroon", "md")}>
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} {t("save")}
        </button>
        {msg && (
          <span
            role="status"
            aria-live="polite"
            className={msg.ok ? "flex items-center gap-1 text-sm font-medium text-emerald" : "text-sm font-medium text-kumkum"}
          >
            {msg.ok && <Check className="size-4" aria-hidden />} {msg.text}
          </span>
        )}
      </div>
    </form>
  );
}

export function SecurityVaultPanel({
  lastLoginFormatted,
  tokenVersion,
}: {
  lastLoginFormatted: string | null;
  tokenVersion: number;
}) {
  const t = useTranslations("Account");
  const router = useRouter();
  const [confirmAll, setConfirmAll] = useState(false);
  const [pending, start] = useTransition();

  return (
    <section className="bg-jaali relative border border-gold/55 bg-ivory-dark/80 p-5 shadow-[var(--shadow-card)] sm:p-6">
      <div aria-hidden className="pointer-events-none absolute inset-[5px] border border-gold/25" />
      <CornerFlourish className="pointer-events-none absolute -top-px -left-px size-8 text-gold/75" />
      <CornerFlourish className="pointer-events-none absolute -top-px -right-px size-8 rotate-90 text-gold/75" />
      <h2 className="tracking-royal relative flex items-center gap-2 font-heading text-xs font-semibold text-maroon uppercase sm:text-sm">
        <Lotus className="h-3.5 shrink-0 text-gold" />
        {t("securityTitle")}
      </h2>
      <p className="relative mt-3 text-sm leading-relaxed text-ink-soft">{t("securityNote")}</p>
      <div className="relative mt-3 flex flex-wrap gap-2">
        <span className="inline-flex items-center gap-1.5 border border-gold/40 bg-ivory px-3 py-1.5 text-xs font-medium text-maroon tabular-nums">
          <ShieldCheck className="size-3.5 text-emerald" aria-hidden />
          {t("sessionVer", { version: tokenVersion + 1 })}
        </span>
        {lastLoginFormatted && (
          <span className="inline-flex items-center gap-2 border border-gold/40 bg-ivory px-3 py-1.5 text-xs font-medium text-maroon tabular-nums">
            <KeyRound className="size-3.5 text-gold-text" aria-hidden />
            {t("lastLogin", { date: lastLoginFormatted })}
          </span>
        )}
      </div>
      <div className="relative mt-5 space-y-2.5 border-t border-gold/30 pt-4">
        <a href="/api/account/export" download className={buttonClass("outline", "sm", "w-full justify-center")}>
          <Download className="size-3.5" aria-hidden />
          {t("exportData")}
        </a>
        {confirmAll ? (
          <div className="space-y-2.5 pt-1" role="group" aria-label={t("confirmSignOutAll")}>
            <p className="text-xs font-semibold text-kumkum">{t("confirmSignOutAll")}</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={pending}
                onClick={() =>
                  start(async () => {
                    await logoutAllCustomerDevices();
                    emitCart(0);
                    router.replace("/");
                    router.refresh();
                  })
                }
                className={cn(
                  "inline-flex min-h-10 items-center gap-1.5 bg-kumkum px-4 text-xs font-semibold text-ivory transition hover:bg-maroon sm:min-h-9",
                  FOCUS_RING,
                )}
              >
                {pending ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <LogOut className="size-3.5" aria-hidden />}
                {t("signOutAll")}
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => setConfirmAll(false)}
                className={cn(
                  "inline-flex min-h-10 items-center border border-line bg-ivory px-3.5 text-xs font-semibold text-ink-soft transition hover:border-maroon hover:text-maroon sm:min-h-9",
                  FOCUS_RING,
                )}
              >
                {t("cancel")}
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmAll(true)}
            className={buttonClass("outline", "sm", "w-full justify-center")}
          >
            <KeyRound className="size-3.5" aria-hidden />
            {t("signOutAll")}
          </button>
        )}
      </div>
    </section>
  );
}

function AddressFormPanel({
  initial,
  onCancel,
  onSaved,
}: {
  initial: {
    id?: string;
    name: string;
    phone: string;
    line1: string;
    line2: string;
    city: string;
    state: string;
    pincode: string;
    gstin: string;
    isDefault: boolean;
  };
  onCancel: () => void;
  onSaved: () => void;
}) {
  const t = useTranslations("Account");
  const [form, setForm] = useState(initial);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setErr(null);
        start(async () => {
          const res = await saveCustomerAddress({
            id: form.id,
            name: form.name,
            phone: form.phone,
            line1: form.line1,
            line2: form.line2,
            city: form.city,
            state: form.state,
            pincode: form.pincode,
            gstin: form.gstin,
            isDefault: form.isDefault,
          });
          if (res.ok) {
            onSaved();
          } else if (res.error === "limit") {
            setErr(t("addressLimit"));
          } else {
            setErr(t("addressInvalid"));
          }
        });
      }}
      className="space-y-3 border border-gold/50 bg-ivory p-4 shadow-[var(--shadow-card)]"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <FormField label={t("addrName")} required>
          {({ id, invalid, describedBy }) => (
            <input
              id={id}
              className={field}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
              required
              minLength={2}
            />
          )}
        </FormField>
        <FormField label={t("addrPhone")} required>
          {({ id, invalid, describedBy }) => (
            <input
              id={id}
              className={cn(field, "font-mono")}
              type="tel"
              inputMode="tel"
              placeholder="+919876543210"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
              required
            />
          )}
        </FormField>
      </div>
      <FormField label={t("addrLine1")} required>
        {({ id, invalid, describedBy }) => (
          <input
            id={id}
            className={field}
            value={form.line1}
            onChange={(e) => setForm({ ...form, line1: e.target.value })}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            required
            minLength={5}
          />
        )}
      </FormField>
      <FormField label={t("addrLine2")}>
        {({ id, invalid, describedBy }) => (
          <input
            id={id}
            className={field}
            value={form.line2}
            onChange={(e) => setForm({ ...form, line2: e.target.value })}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
          />
        )}
      </FormField>
      <div className="grid gap-3 sm:grid-cols-2">
        <FormField label={t("addrCity")} required>
          {({ id, invalid, describedBy }) => (
            <input
              id={id}
              className={field}
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
              required
              minLength={2}
            />
          )}
        </FormField>
        <FormField label={t("addrPincode")} required>
          {({ id, invalid, describedBy }) => (
            <input
              id={id}
              className={cn(field, "font-mono")}
              inputMode="numeric"
              pattern="[1-9][0-9]{5}"
              maxLength={6}
              placeholder="360001"
              value={form.pincode}
              onChange={(e) => setForm({ ...form, pincode: e.target.value.replace(/\D/g, "").slice(0, 6) })}
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
              required
            />
          )}
        </FormField>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <FormField label={t("addrState")} required>
          {({ id, invalid, describedBy }) => (
            <select
              id={id}
              className={field}
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
              required
            >
              <option value="">{t("addrChooseState")}</option>
              {STATE_NAMES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          )}
        </FormField>
        <FormField label={t("addrGstin")}>
          {({ id, invalid, describedBy }) => (
            <input
              id={id}
              className={cn(field, "font-mono uppercase")}
              maxLength={15}
              placeholder="22AAAAA0000A1Z5"
              value={form.gstin}
              onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
            />
          )}
        </FormField>
      </div>
      <label className="flex cursor-pointer items-center gap-2 text-xs text-ink-soft">
        <input
          type="checkbox"
          checked={form.isDefault}
          onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
          className="size-4 accent-maroon"
        />
        <span>{t("makeDefault")}</span>
      </label>
      {err && (
        <p role="alert" className="text-xs font-medium text-kumkum">
          {err}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button type="submit" disabled={pending} className={buttonClass("maroon", "sm")}>
          {pending && <Loader2 className="size-3.5 animate-spin" aria-hidden />}
          {form.id ? t("updateAddress") : t("saveAddress")}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={onCancel}
          className={cn(
            "inline-flex min-h-9 items-center gap-1 border border-line bg-ivory px-3.5 text-xs font-semibold text-ink-soft transition hover:border-maroon hover:text-maroon",
            FOCUS_RING,
          )}
        >
          <X className="size-3.5" aria-hidden />
          {t("cancel")}
        </button>
      </div>
    </form>
  );
}

export function AddressBook({
  addresses,
  defaultName,
  defaultPhone,
}: {
  addresses: AccountAddressItem[];
  defaultName: string;
  defaultPhone: string;
}) {
  const t = useTranslations("Account");
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const blankInitial = {
    name: defaultName,
    phone: defaultPhone,
    line1: "",
    line2: "",
    city: "",
    state: "Gujarat",
    pincode: "",
    gstin: "",
    isDefault: addresses.length === 0,
  };

  return (
    <div className="relative space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {notice ? (
          <span role="status" className="flex items-center gap-1 text-xs font-medium text-emerald">
            <Check className="size-3.5" aria-hidden />
            {notice}
          </span>
        ) : (
          <span />
        )}
        <button
          type="button"
          onClick={() => {
            setEditingId(null);
            setNotice(null);
            setAdding((v) => !v);
          }}
          className={cn(
            "inline-flex min-h-9 items-center gap-1.5 border border-gold/60 bg-ivory px-3 text-xs font-semibold text-maroon transition hover:border-maroon hover:bg-sandal",
            FOCUS_RING,
          )}
        >
          {adding ? <X className="size-3.5" aria-hidden /> : <Plus className="size-3.5" aria-hidden />}
          {adding ? t("cancel") : t("addAddress")}
        </button>
      </div>

      {adding && (
        <AddressFormPanel
          initial={blankInitial}
          onCancel={() => setAdding(false)}
          onSaved={() => {
            setAdding(false);
            setNotice(t("addressSaved"));
            router.refresh();
          }}
        />
      )}

      {addresses.length === 0 && !adding ? (
        <p className="text-sm text-ink-soft">{t("noAddresses")}</p>
      ) : (
        <ul className="space-y-3">
          {addresses.map((a) => (
            <li key={a.id} className="border border-gold/45 bg-ivory p-4 text-sm leading-relaxed shadow-[var(--shadow-card)]">
              {editingId === a.id ? (
                <AddressFormPanel
                  initial={{
                    id: a.id,
                    name: a.name,
                    phone: a.phone,
                    line1: a.line1,
                    line2: a.line2 ?? "",
                    city: a.city,
                    state: a.state,
                    pincode: a.pincode,
                    gstin: a.gstin ?? "",
                    isDefault: a.isDefault,
                  }}
                  onCancel={() => setEditingId(null)}
                  onSaved={() => {
                    setEditingId(null);
                    setNotice(t("addressSaved"));
                    router.refresh();
                  }}
                />
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong className="font-display text-lg text-maroon">{a.name}</strong>
                    {a.isDefault && (
                      <span className="border border-gold/60 bg-maroon px-2.5 py-0.5 font-heading text-[10px] tracking-[0.14em] text-gold-100 uppercase">
                        {t("defaultBadge")}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 font-mono text-xs text-ink-soft tabular-nums">{a.maskedPhone}</p>
                  <p className="mt-2 text-ink-soft">
                    {a.line1}
                    {a.line2 && `, ${a.line2}`}, {a.city}, {a.state} – {a.pincode}
                  </p>
                  {a.gstin && (
                    <p className="mt-1 font-mono text-xs text-ink-soft">GSTIN: {a.gstin}</p>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-gold/20 pt-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setAdding(false);
                        setNotice(null);
                        setEditingId(a.id);
                      }}
                      className={cn(
                        "inline-flex min-h-10 items-center gap-1.5 border border-line bg-ivory px-2.5 text-xs font-semibold text-ink-soft transition hover:border-maroon hover:text-maroon sm:min-h-9",
                        FOCUS_RING,
                      )}
                    >
                      <Pencil className="size-3" aria-hidden />
                      {t("editAddress")}
                    </button>
                    {!a.isDefault && <SetDefaultAddressButton id={a.id} />}
                    <DeleteAddressButton id={a.id} />
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function SetDefaultAddressButton({ id }: { id: string }) {
  const t = useTranslations("Account");
  const router = useRouter();
  const [pending, start] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await setDefaultAddress(id);
          router.refresh();
        })
      }
      className={cn(
        "inline-flex min-h-10 items-center gap-1.5 border border-gold/50 bg-ivory px-2.5 text-xs font-semibold text-maroon transition hover:border-gold hover:bg-sandal sm:min-h-9",
        FOCUS_RING,
      )}
    >
      {pending ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <Star className="size-3.5 text-gold-600" aria-hidden />}
      {t("setDefault")}
    </button>
  );
}

export function DeleteAddressButton({ id }: { id: string }) {
  const t = useTranslations("Account");
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();

  if (confirming) {
    return (
      <div className="flex flex-wrap items-center gap-2 pt-1" role="group" aria-label={t("confirmDelete")}>
        <span className="text-xs font-semibold text-kumkum">{t("confirmDelete")}</span>
        <button
          type="button"
          disabled={pending}
          onClick={() => start(async () => { await deleteAddress(id); router.refresh(); })}
          className={cn(
            "inline-flex min-h-10 items-center gap-1 bg-kumkum px-3 text-xs font-semibold text-ivory transition hover:bg-maroon sm:min-h-9",
            FOCUS_RING,
          )}
        >
          {pending ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <Trash2 className="size-3.5" aria-hidden />} {t("delete")}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => setConfirming(false)}
          className={cn(
            "inline-flex min-h-10 items-center border border-line px-3 text-xs font-semibold text-ink-soft transition hover:border-maroon hover:text-maroon sm:min-h-9",
            FOCUS_RING,
          )}
        >
          {t("cancel")}
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      className={cn("inline-flex min-h-10 items-center gap-1.5 px-1 text-sm text-ink-soft transition hover:text-kumkum sm:min-h-9", FOCUS_RING)}
    >
      <Trash2 className="size-4" aria-hidden /> {t("delete")}
    </button>
  );
}

export function LogoutButton({ variant = "outline-light" }: { variant?: "outline" | "outline-light" }) {
  const t = useTranslations("Account");
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await logoutCustomer();
          emitCart(0);
          router.replace("/");
          router.refresh();
        })
      }
      className={buttonClass(variant, "sm")}
    >
      {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <LogOut className="size-4" aria-hidden />}
      {t("logout")}
    </button>
  );
}
