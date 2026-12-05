"use client";

import { useRef, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { CreditCard, Loader2, Lock, Truck } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { buttonClass } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { emitCart } from "@/components/shop/events";
import { checkout, verifyRazorpayPayment, type CheckoutInput } from "@/lib/shop/actions";
import { STATE_NAMES } from "@/lib/shop/states";
import { formatINR } from "@/lib/pricing";
import { cn } from "@/lib/cn";
import { STORE_FIELD } from "@/lib/design-tokens";
import { openRazorpay } from "@/components/shop/razorpay-client";

interface SavedAddress {
  id: string;
  name: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  pincode: string;
}

const field = STORE_FIELD;
type AddrField = "name" | "phone" | "line1" | "city" | "state" | "pincode" | "gstin";

export function CheckoutClient({
  addresses,
  total,
  phone,
  name,
  email,
  cod,
  online,
}: {
  addresses: SavedAddress[];
  total: number;
  phone: string;
  name: string;
  email: string;
  cod: { enabled: boolean; limit: number };
  online: "razorpay" | "test" | "off";
}) {
  const t = useTranslations("Checkout");
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<AddrField, string>>>({});
  const alertRef = useRef<HTMLDivElement>(null);
  const [addressId, setAddressId] = useState<string | "new">(addresses[0]?.id ?? "new");
  const [addr, setAddr] = useState({ name, phone: phone.replace("+91", ""), line1: "", line2: "", city: "", state: "", pincode: "" });
  const [save, setSave] = useState(true);
  const [gstin, setGstin] = useState("");
  const codAllowed = cod.enabled && total <= cod.limit;
  const [method, setMethod] = useState<"RAZORPAY" | "COD">(online !== "off" ? "RAZORPAY" : "COD");

  const set = (k: keyof typeof addr, v: string) => setAddr((a) => ({ ...a, [k]: v }));

  const validateField = (f: AddrField, val: string): string | undefined => {
    const v = val.trim();
    if (f === "name" && v.length < 2) return t("err_name");
    if (f === "phone" && !/^(?:\+?91)?[6-9]\d{9}$/.test(v.replace(/[\s-]/g, ""))) return t("err_phone");
    if (f === "line1" && v.length < 5) return t("err_line1");
    if (f === "city" && v.length < 2) return t("err_city");
    if (f === "pincode" && !/^[1-9]\d{5}$/.test(v)) return t("err_pincode");
    if (f === "state" && !v) return t("err_state");
    if (f === "gstin" && v && !/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/.test(v.toUpperCase())) return t("err_gstin");
    return undefined;
  };

  const onBlurField = (f: AddrField, val: string) => {
    const msg = validateField(f, val);
    setFieldErrors((prev) => ({ ...prev, [f]: msg }));
  };

  const focusErrorBanner = () => {
    setTimeout(() => {
      alertRef.current?.focus();
      alertRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 10);
  };

  const submit = () =>
    start(async () => {
      setError(null);
      const nextErrors: Partial<Record<AddrField, string>> = {};
      if (addressId === "new") {
        (["name", "phone", "line1", "city", "pincode", "state"] as const).forEach((k) => {
          const msg = validateField(k, addr[k]);
          if (msg) nextErrors[k] = msg;
        });
      }
      const gstMsg = validateField("gstin", gstin);
      if (gstMsg) nextErrors.gstin = gstMsg;
      if (Object.keys(nextErrors).length > 0) {
        setFieldErrors(nextErrors);
        setError(Object.values(nextErrors)[0] ?? t("err_address"));
        focusErrorBanner();
        return;
      }

      const input: CheckoutInput = {
        ...(addressId === "new" ? { address: addr, saveAddress: save } : { addressId }),
        gstin,
        method,
        expectedTotal: total,
      };
      const res = await checkout(input);
      if (!res.ok) {
        const key = res.error === "invalid" ? `err_${"field" in res && res.field ? res.field : "address"}` : `err_${res.error}`;
        const msg = t(key as Parameters<typeof t>[0]);
        setError(msg);
        if (res.error === "invalid" && "field" in res && res.field) {
          setFieldErrors((p) => ({ ...p, [res.field as AddrField]: msg }));
        }
        if (res.error === "cartChanged" || res.error === "outOfStock") router.refresh();
        focusErrorBanner();
        return;
      }
      const next = res.next;
      if (next.kind === "done") {
        emitCart(0);
        return router.replace(`/account/orders/${res.number}?placed=1`);
      }
      if (next.kind === "test") return router.push(`/checkout/test-pay/${res.number}`);

      // Real Razorpay checkout
      const opened = await openRazorpay({
        keyId: next.keyId,
        razorpayOrderId: next.razorpayOrderId,
        amount: next.amount,
        orderNumber: res.number,
        prefill: { contact: phone, name, email },
        onPaid: (r) =>
          start(async () => {
            await verifyRazorpayPayment(res.number, r.razorpay_order_id, r.razorpay_payment_id, r.razorpay_signature);
            emitCart(0);
            router.replace(`/account/orders/${res.number}?placed=1`);
          }),
        onDismiss: () => router.replace(`/account/orders/${res.number}?cancelled=1`),
      });
      if (!opened) {
        setError(t("err_paymentFailed"));
        focusErrorBanner();
      }
    });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="space-y-8"
    >
      {error && (
        <div
          ref={alertRef}
          role="alert"
          tabIndex={-1}
          className="border border-kumkum/35 bg-kumkum/5 px-4 py-3 text-sm font-medium text-kumkum outline-none focus:ring-2 focus:ring-kumkum/40"
        >
          {error}
        </div>
      )}

      <section>
        <h2 className="tracking-royal mb-4 font-heading text-sm font-semibold text-maroon uppercase">{t("address")}</h2>
        <div className="space-y-3">
          {addresses.map((a) => (
            <label key={a.id} className={cn("flex min-h-11 cursor-pointer gap-3 border p-4 transition", addressId === a.id ? "border-gold bg-sandal/40" : "border-line hover:border-gold/60")}>
              <input type="radio" name="address" checked={addressId === a.id} onChange={() => setAddressId(a.id)} className="mt-1 accent-maroon" />
              <span className="text-sm leading-relaxed">
                <strong className="text-maroon">{a.name}</strong> · {a.phone}
                <br />
                {a.line1}
                {a.line2 && `, ${a.line2}`}, {a.city}, {a.state} – {a.pincode}
              </span>
            </label>
          ))}
          {addresses.length > 0 && (
            <label className={cn("flex min-h-11 cursor-pointer items-center gap-3 border p-4 transition", addressId === "new" ? "border-gold bg-sandal/40" : "border-line hover:border-gold/60")}>
              <input type="radio" name="address" checked={addressId === "new"} onChange={() => setAddressId("new")} className="accent-maroon" />
              <span className="text-sm font-semibold text-maroon">{t("newAddress")}</span>
            </label>
          )}
        </div>

        {addressId === "new" && (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <FormField label={t("name")} required error={fieldErrors.name}>
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  className={cn(field, invalid && "border-kumkum")}
                  value={addr.name}
                  onChange={(e) => set("name", e.target.value)}
                  onBlur={(e) => onBlurField("name", e.target.value)}
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                  autoComplete="name"
                  required
                />
              )}
            </FormField>
            <FormField label={t("phone")} required error={fieldErrors.phone}>
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  className={cn(field, invalid && "border-kumkum")}
                  value={addr.phone}
                  onChange={(e) => set("phone", e.target.value)}
                  onBlur={(e) => onBlurField("phone", e.target.value)}
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                  inputMode="tel"
                  autoComplete="tel-national"
                  required
                />
              )}
            </FormField>
            <FormField label={t("line1")} required error={fieldErrors.line1} className="sm:col-span-2">
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  className={cn(field, invalid && "border-kumkum")}
                  value={addr.line1}
                  onChange={(e) => set("line1", e.target.value)}
                  onBlur={(e) => onBlurField("line1", e.target.value)}
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                  autoComplete="address-line1"
                  required
                />
              )}
            </FormField>
            <FormField label={t("line2")} className="sm:col-span-2">
              {({ id }) => (
                <input
                  id={id}
                  className={field}
                  value={addr.line2}
                  onChange={(e) => set("line2", e.target.value)}
                  autoComplete="address-line2"
                />
              )}
            </FormField>
            <FormField label={t("city")} required error={fieldErrors.city}>
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  className={cn(field, invalid && "border-kumkum")}
                  value={addr.city}
                  onChange={(e) => set("city", e.target.value)}
                  onBlur={(e) => onBlurField("city", e.target.value)}
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                  autoComplete="address-level2"
                  required
                />
              )}
            </FormField>
            <FormField label={t("pincode")} required error={fieldErrors.pincode}>
              {({ id, describedBy, invalid }) => (
                <input
                  id={id}
                  className={cn(field, invalid && "border-kumkum")}
                  value={addr.pincode}
                  onChange={(e) => set("pincode", e.target.value.replace(/\D/g, ""))}
                  onBlur={(e) => onBlurField("pincode", e.target.value)}
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                  inputMode="numeric"
                  maxLength={6}
                  autoComplete="postal-code"
                  required
                />
              )}
            </FormField>
            <FormField label={t("state")} required error={fieldErrors.state} className="sm:col-span-2">
              {({ id, describedBy, invalid }) => (
                <select
                  id={id}
                  className={cn(field, invalid && "border-kumkum")}
                  value={addr.state}
                  onChange={(e) => set("state", e.target.value)}
                  onBlur={(e) => onBlurField("state", e.target.value)}
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                  required
                >
                  <option value="">{t("chooseState")}</option>
                  {STATE_NAMES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              )}
            </FormField>
            <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm sm:col-span-2">
              <input type="checkbox" checked={save} onChange={(e) => setSave(e.target.checked)} className="size-4 accent-maroon" /> {t("saveAddress")}
            </label>
          </div>
        )}

        <FormField label={t("gstin")} error={fieldErrors.gstin} className="mt-5">
          {({ id, describedBy, invalid }) => (
            <input
              id={id}
              className={cn(field, "uppercase sm:max-w-xs", invalid && "border-kumkum")}
              value={gstin}
              onChange={(e) => setGstin(e.target.value.toUpperCase())}
              onBlur={(e) => onBlurField("gstin", e.target.value)}
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
              maxLength={15}
            />
          )}
        </FormField>
      </section>

      <section>
        <h2 className="tracking-royal mb-4 font-heading text-sm font-semibold text-maroon uppercase">{t("payment")}</h2>
        <div className="space-y-3">
          {online !== "off" && (
            <label className={cn("flex min-h-11 cursor-pointer gap-3 border p-4 transition", method === "RAZORPAY" ? "border-gold bg-sandal/40" : "border-line hover:border-gold/60")}>
              <input type="radio" name="method" checked={method === "RAZORPAY"} onChange={() => setMethod("RAZORPAY")} className="mt-1 accent-maroon" />
              <span>
                <span className="flex items-center gap-2 font-semibold text-maroon">
                  <CreditCard className="size-4" aria-hidden /> {online === "test" ? t("onlineTest") : t("online")}
                </span>
                <span className="text-sm text-ink-soft">{t("onlineHint")}</span>
              </span>
            </label>
          )}
          <label className={cn("flex min-h-11 gap-3 border p-4 transition", !codAllowed ? "cursor-not-allowed opacity-60" : "cursor-pointer", method === "COD" ? "border-gold bg-sandal/40" : "border-line hover:border-gold/60")}>
            <input type="radio" name="method" disabled={!codAllowed} checked={method === "COD"} onChange={() => setMethod("COD")} className="mt-1 accent-maroon" />
            <span>
              <span className="flex items-center gap-2 font-semibold text-maroon">
                <Truck className="size-4" aria-hidden /> {t("cod")}
              </span>
              <span className="text-sm text-ink-soft">{!cod.enabled ? t("codOff") : codAllowed ? t("codHint") : t("codLimit", { amount: formatINR(cod.limit) })}</span>
            </span>
          </label>
        </div>
      </section>

      <button type="submit" disabled={pending || (method === "COD" && !codAllowed) || (method === "RAZORPAY" && online === "off")} className={buttonClass("gold", "lg", "w-full")}>
        {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Lock className="size-4" aria-hidden />}
        {pending ? t("processing") : method === "COD" ? t("place", { amount: formatINR(total) }) : t("pay", { amount: formatINR(total) })}
      </button>
      <p className="text-center text-xs text-ink-soft">{t("secure")}</p>
    </form>
  );
}
