import type { Metadata } from "next";
import { Card, PageTitle, Td, Th } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { db } from "@/lib/db";
import { formatINR, PURITY_LABEL } from "@/lib/pricing";
import { PURITIES } from "./purities";
import { RatesForm } from "./RatesForm";

export const metadata: Metadata = { title: "Gold & metal rates" };

const dt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

export default async function RatesPage() {
  await requireAdmin("rates");
  const [rates, history, gold] = await Promise.all([
    db.metalRate.findMany(),
    db.rateHistory.findMany({ orderBy: { createdAt: "desc" }, take: 30 }),
    db.product.count({ where: { pricingMode: "GOLD_RATE" } }),
  ]);
  const rows = PURITIES.map((p) => {
    const r = rates.find((x) => x.purity === p.purity);
    return { purity: p.purity, label: p.label, rate: r ? Number(r.ratePerGram) : null };
  });
  const last = rates.reduce<Date | null>((d, r) => (!d || r.updatedAt > d ? r.updatedAt : d), null);

  return (
    <>
      <PageTitle
        title="Gold & metal rates"
        subtitle={`Set today's rate per gram. ${gold} gold-rate products are re-priced when you save.${last ? ` Last updated ${dt.format(last)}.` : ""}`}
      />
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card title="Today's rates">
          <RatesForm rows={rows} />
        </Card>
        <Card title="Recent changes">
          {history.length === 0 ? (
            <p className="text-sm text-ink-soft">No changes yet.</p>
          ) : (
            <>
              <ul className="divide-y divide-line sm:hidden">
                {history.map((h) => (
                  <li key={h.id} className="flex items-center justify-between gap-3 py-3 text-sm first:pt-0 last:pb-0">
                    <div>
                      <p className="font-semibold text-maroon">{PURITY_LABEL[h.purity]}</p>
                      <p className="text-xs text-ink-soft">
                        {dt.format(h.createdAt)}
                        {h.createdBy && ` · ${h.createdBy}`}
                      </p>
                    </div>
                    <span className="font-semibold text-kumkum tabular-nums">{formatINR(Number(h.ratePerGram))}</span>
                  </li>
                ))}
              </ul>
              <div className="-mx-5 hidden overflow-x-auto sm:-mx-6 sm:block">
              <table className="w-full text-sm">
                <thead className="border-b border-line">
                  <tr>
                    <Th>When</Th>
                    <Th>Purity</Th>
                    <Th className="text-right">Rate/g</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {history.map((h) => (
                    <tr key={h.id}>
                      <Td className="text-xs whitespace-nowrap text-ink-soft">
                        {dt.format(h.createdAt)}
                        {h.createdBy && <span className="block">{h.createdBy}</span>}
                      </Td>
                      <Td>{PURITY_LABEL[h.purity]}</Td>
                      <Td className="text-right font-semibold tabular-nums">{formatINR(Number(h.ratePerGram))}</Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
        </Card>
      </div>
    </>
  );
}
