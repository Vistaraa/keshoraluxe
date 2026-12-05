"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, RefreshCw } from "lucide-react";
import { Badge, Btn, Notice, Td, Th } from "@/components/admin/ui";
import { cn } from "@/lib/cn";
import { isDirectImageSrc, sizedImageSrc } from "@/lib/images";
import { bulkUpdateProducts } from "./actions";

export interface AdminProductRow {
  id: string;
  sku: string;
  name: string;
  category: string;
  purityLabel: string;
  netWeight: string;
  priceLabel: string;
  pricingOnRequest: boolean;
  stock: number;
  status: "LIVE" | "DRAFT" | "ARCHIVED";
  imageUrl: string | null;
}

export function ProductsBulkTable({ rows }: { rows: AdminProductRow[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const allSelected = rows.length > 0 && selected.length === rows.length;
  const toggleAll = () => setSelected(allSelected ? [] : rows.map((r) => r.id));
  const toggle = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const run = (op: "LIVE" | "DRAFT" | "ARCHIVED" | "REPRICE") => {
    setMsg(null);
    start(async () => {
      const res = await bulkUpdateProducts(selected, op);
      setMsg(res.ok ? { ok: true, text: res.message ?? "Updated." } : { ok: false, text: res.error });
      if (res.ok) {
        setSelected([]);
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-4">
      {msg && <Notice kind={msg.ok ? "ok" : "error"}>{msg.text}</Notice>}

      {selected.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border border-gold/60 bg-ivory-dark/80 px-4 py-3">
          <span className="font-heading text-xs font-semibold tracking-wider text-maroon uppercase">
            {selected.length} piece{selected.length === 1 ? "" : "s"} selected
          </span>
          <div className="flex flex-wrap gap-2">
            <Btn variant="primary" disabled={pending} onClick={() => run("LIVE")} className="btn-rajshahi--sm min-h-9 px-3 text-[11px] sm:min-h-9">
              {pending && <Loader2 className="size-3.5 animate-spin" aria-hidden />} Publish Live
            </Btn>
            <Btn variant="outline" disabled={pending} onClick={() => run("DRAFT")} className="btn-rajshahi--sm min-h-9 px-3 text-[11px] sm:min-h-9">
              Set Draft
            </Btn>
            <Btn variant="outline" disabled={pending} onClick={() => run("ARCHIVED")} className="btn-rajshahi--sm min-h-9 px-3 text-[11px] sm:min-h-9">
              Archive
            </Btn>
            <Btn variant="gold" disabled={pending} onClick={() => run("REPRICE")} className="btn-rajshahi--sm min-h-9 px-3 text-[11px] sm:min-h-9">
              <RefreshCw className="size-3.5" aria-hidden /> Recalculate Prices
            </Btn>
          </div>
        </div>
      )}

      {/* Mobile cards */}
      <ul className="divide-y divide-gold/25 md:hidden">
        {rows.map((p) => (
          <li key={p.id} className="flex items-start gap-3 py-3.5">
            <input
              type="checkbox"
              aria-label={`Select ${p.name}`}
              checked={selected.includes(p.id)}
              onChange={() => toggle(p.id)}
              className="mt-4 size-4 shrink-0 accent-maroon"
            />
            <Link href={`/admin/products/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3">
              <span className="relative size-14 shrink-0 overflow-hidden border border-gold/35 bg-ivory">
                {p.imageUrl && (
                  <Image src={sizedImageSrc(p.imageUrl, 240)} alt="" fill sizes="56px" unoptimized={isDirectImageSrc(p.imageUrl)} className="object-cover" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-semibold text-maroon">{p.name}</span>
                  <Badge tone={p.status === "LIVE" ? "green" : p.status === "DRAFT" ? "gold" : "neutral"}>
                    {p.status.toLowerCase()}
                  </Badge>
                </div>
                <p className="text-xs text-ink-soft">
                  {p.sku} · {p.purityLabel} · {p.netWeight} g
                </p>
                <div className="mt-1 flex items-center justify-between text-xs">
                  <span className="font-semibold text-kumkum tabular-nums">{p.priceLabel}</span>
                  <span className={cn("tabular-nums", p.stock === 0 ? "font-semibold text-kumkum" : "text-ink-soft")}>
                    Stock: {p.stock}
                  </span>
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>

      {/* Desktop table */}
      <div className="-mx-4 hidden overflow-x-auto md:block sm:-mx-6">
        <table className="w-full min-w-[780px] text-sm">
          <thead className="border-y border-gold/35 bg-ivory-dark/70">
            <tr>
              <Th className="w-10 pr-0">
                <input
                  type="checkbox"
                  aria-label="Select all products on page"
                  checked={allSelected}
                  onChange={toggleAll}
                  className="size-4 accent-maroon"
                />
              </Th>
              <Th>Product</Th>
              <Th>Category</Th>
              <Th>Purity · net</Th>
              <Th className="text-right">Price today</Th>
              <Th className="text-right">Stock</Th>
              <Th>Status</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gold/25">
            {rows.map((p) => (
              <tr key={p.id} className="hover:bg-ivory-dark/45">
                <Td className="pr-0">
                  <input
                    type="checkbox"
                    aria-label={`Select ${p.name}`}
                    checked={selected.includes(p.id)}
                    onChange={() => toggle(p.id)}
                    className="size-4 accent-maroon"
                  />
                </Td>
                <Td>
                  <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3">
                    <span className="relative size-12 shrink-0 overflow-hidden border border-gold/35 bg-ivory">
                      {p.imageUrl && (
                        <Image src={sizedImageSrc(p.imageUrl, 240)} alt="" fill sizes="48px" unoptimized={isDirectImageSrc(p.imageUrl)} className="object-cover" />
                      )}
                    </span>
                    <span>
                      <span className="block font-semibold text-maroon hover:underline">{p.name}</span>
                      <span className="font-mono text-xs text-ink-soft">{p.sku}</span>
                    </span>
                  </Link>
                </Td>
                <Td className="text-ink-soft">{p.category}</Td>
                <Td className="whitespace-nowrap text-ink-soft">
                  {p.purityLabel} · {p.netWeight} g
                </Td>
                <Td className="text-right font-semibold whitespace-nowrap tabular-nums">
                  {p.pricingOnRequest ? <span className="text-ink-soft italic">On request</span> : p.priceLabel}
                </Td>
                <Td className={`text-right tabular-nums ${p.stock === 0 ? "text-kumkum" : ""}`}>{p.stock}</Td>
                <Td>
                  <Badge tone={p.status === "LIVE" ? "green" : p.status === "DRAFT" ? "gold" : "neutral"}>
                    {p.status.toLowerCase()}
                  </Badge>
                </Td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
