import { jsonNoStore } from "@/lib/api-http";
import { getGstRate, getRateDeltas, getRateRows, getRates } from "@/lib/catalog";
import { db } from "@/lib/db";
import { syncDailyRatesIfStale } from "@/lib/live-rates";
import { computeRateDeltas, PURITY_LABEL, type RateTable } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export async function GET() {
  const sync = await syncDailyRatesIfStale();

  let rows;
  let table: RateTable;
  let deltas;
  let gstRate: number;

  if (sync.synced) {
    // Bypass storeCache on the sync request itself so clients receive the new daily rates immediately.
    const [freshRows, history, gst] = await Promise.all([
      db.metalRate.findMany({ orderBy: { ratePerGram: "desc" } }),
      db.rateHistory.findMany({ orderBy: { createdAt: "desc" }, take: 60, select: { purity: true, ratePerGram: true } }),
      getGstRate(),
    ]);
    rows = freshRows.map((r) => ({ purity: r.purity, metal: r.metal, rate: Number(r.ratePerGram), updatedAt: r.updatedAt }));
    table = Object.fromEntries(rows.map((r) => [r.purity, r.rate])) as RateTable;
    deltas = computeRateDeltas(
      table,
      history.map((h) => ({ purity: h.purity, ratePerGram: Number(h.ratePerGram) })),
    );
    gstRate = gst;
  } else {
    [rows, table, deltas, gstRate] = await Promise.all([getRateRows(), getRates(), getRateDeltas(), getGstRate()]);
  }

  const updatedAt = rows.reduce<Date | null>((latest, r) => (!latest || r.updatedAt > latest ? r.updatedAt : latest), null);

  return jsonNoStore({
    rates: rows.map((r) => ({
      purity: r.purity,
      label: PURITY_LABEL[r.purity],
      metal: r.metal,
      rate: r.rate,
      per10g: r.rate * 10,
      delta: deltas[r.purity]?.delta ?? 0,
      prev: deltas[r.purity]?.prev ?? null,
      updatedAt: r.updatedAt.toISOString(),
    })),
    table,
    deltas,
    gstRate,
    updatedAt: updatedAt?.toISOString() ?? null,
  });
}
