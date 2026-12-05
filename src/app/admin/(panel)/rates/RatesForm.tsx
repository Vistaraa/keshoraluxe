"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RefreshCw } from "lucide-react";
import { Checkbox, Field, Input, Notice, btnCls, type ActionResult } from "@/components/admin/ui";
import { useFormAction } from "@/components/admin/useFormAction";
import { formatINR } from "@/lib/pricing";
import { saveRates, syncMarketRates } from "./actions";

export function RatesForm({ rows }: { rows: { purity: string; label: string; rate: number | null }[] }) {
  const router = useRouter();
  const [state, action, pending] = useFormAction<ActionResult | null>(saveRates, null);
  const [syncState, setSyncState] = useState<ActionResult | null>(null);
  const [syncing, startSync] = useTransition();
  const [values, setValues] = useState(() => Object.fromEntries(rows.map((r) => [r.purity, r.rate?.toString() ?? ""])));

  const rowsKey = JSON.stringify(rows);
  const prevRowsKey = useRef(rowsKey);

  useEffect(() => {
    if (prevRowsKey.current === rowsKey) return;
    prevRowsKey.current = rowsKey;
    setValues(Object.fromEntries(rows.map((r) => [r.purity, r.rate?.toString() ?? ""])));
  }, [rowsKey, rows]);

  const handleLiveSync = () => {
    startSync(async () => {
      const res = await syncMarketRates();
      setSyncState(res);
      if (res.ok) router.refresh();
    });
  };

  const banner = syncState ?? state;

  return (
    <form
      onSubmit={(e) => {
        setSyncState(null);
        action(e);
      }}
      className="space-y-5"
    >
      {banner && (banner.ok ? <Notice>{banner.message}</Notice> : <Notice kind="error">{banner.error}</Notice>)}
      <div className="grid gap-4 sm:grid-cols-2">
        {rows.map((r) => {
          const n = Number(values[r.purity]);
          const changed = r.rate !== null && values[r.purity] !== "" && n !== r.rate;
          const pct = changed && r.rate ? ((n - r.rate) / r.rate) * 100 : 0;
          return (
            <Field
              key={r.purity}
              label={`${r.label} — ₹ per gram`}
              hint={
                changed
                  ? `Was ${formatINR(r.rate!)} → ${pct > 0 ? "+" : ""}${pct.toFixed(2)}% · 10 g = ${formatINR(n * 10)}`
                  : r.rate === null
                    ? "Not set — leave empty if you don't sell this purity"
                    : `10 g = ${formatINR(r.rate * 10)}`
              }
              error={!state?.ok ? state?.fields?.[r.purity] : undefined}
            >
              <Input
                name={r.purity}
                inputMode="decimal"
                value={values[r.purity]}
                onChange={(e) => setValues({ ...values, [r.purity]: e.target.value })}
                placeholder="e.g. 11780"
                className={changed ? (Math.abs(pct) > 25 ? "border-kumkum" : "border-gold") : undefined}
              />
            </Field>
          );
        })}
      </div>
      {!state?.ok && state?.fields?.confirmBig && <Checkbox name="confirmBig" label="I've checked these rates — save anyway" />}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending || syncing} className={btnCls("primary")}>
          {pending && <Loader2 className="size-4 animate-spin" />} Save rates & update prices
        </button>
        <button type="button" onClick={handleLiveSync} disabled={pending || syncing} className={btnCls("gold")}>
          {syncing ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />} Sync live market rates now
        </button>
      </div>
    </form>
  );
}
