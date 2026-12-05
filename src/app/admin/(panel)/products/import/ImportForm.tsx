"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  ExternalLink,
  FileSpreadsheet,
  FileUp,
  ImagePlus,
  Loader2,
  Sparkles,
} from "lucide-react";
import { ImageUploader, type UploadedImage } from "@/components/admin/ImageUploader";
import { Badge, Btn, BtnLink, Checkbox, Notice, Td, Th } from "@/components/admin/ui";
import type { ImportRow } from "@/lib/admin/product-import";
import { cn } from "@/lib/cn";

type ImportPreviewState =
  | { ok: true; rows: ImportRow[] }
  | { ok: false; error: string };

export function ImportForm() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [autoPublish, setAutoPublish] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [preview, setPreview] = useState<ImportPreviewState | null>(null);
  const [done, setDone] = useState<{
    created: number;
    updated: number;
    skipped: number;
    liveCount: number;
  } | null>(null);
  const [helperImages, setHelperImages] = useState<UploadedImage[]>([]);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const [showMediaHelper, setShowMediaHelper] = useState(false);
  const [pending, start] = useTransition();

  const requestImportApi = async (
    file: File,
    mode: "preview" | "import",
    publishFlag: boolean,
  ) => {
    const form = new FormData();
    form.append("file", file);
    form.append("mode", mode);
    form.append("autoPublish", publishFlag ? "true" : "false");
    const res = await fetch("/api/admin/products/import", {
      method: "POST",
      body: form,
    });
    return (await res.json().catch(() => ({ ok: false, error: "Unexpected server response." }))) as
      | ImportPreviewState
      | { ok: true; created: number; updated: number; skipped: number; liveCount: number };
  };

  const runPreview = (file: File | null, publishFlag: boolean) => {
    if (!file) return;
    setDone(null);
    setSelectedFile(file);
    start(async () => {
      const data = await requestImportApi(file, "preview", publishFlag);
      setPreview(data as ImportPreviewState);
    });
  };

  const confirmImport = () => {
    if (!selectedFile) return;
    start(async () => {
      const data = await requestImportApi(selectedFile, "import", autoPublish);
      if (!data.ok) {
        setPreview({ ok: false, error: data.error });
        return;
      }
      if ("created" in data) {
        setDone({
          created: data.created,
          updated: data.updated,
          skipped: data.skipped,
          liveCount: data.liveCount,
        });
        setPreview(null);
        setSelectedFile(null);
      }
    });
  };

  const copyText = async (val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedUrl(val);
      setTimeout(() => setCopiedUrl((c) => (c === val ? null : c)), 1800);
    } catch {
      /* ignore clipboard denial */
    }
  };

  const rows = preview?.ok ? preview.rows : [];
  const validRows = rows.filter((r) => r.errors.length === 0);
  const badRows = rows.length - validRows.length;
  const newCount = validRows.filter((r) => r.action === "create").length;
  const updateCount = validRows.filter((r) => r.action === "update").length;
  const liveReadyCount = validRows.filter((r) => r.status === "LIVE").length;

  return (
    <div className="space-y-6">
      {/* Dropzone */}
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          runPreview(e.dataTransfer.files?.[0] ?? null, autoPublish);
        }}
        className={cn(
          "bg-jaali relative flex cursor-pointer flex-col items-center gap-2.5 border-2 border-dashed px-6 py-10 text-center transition",
          dragOver
            ? "border-maroon bg-gold-50/70"
            : "border-gold/55 bg-ivory-dark/45 hover:border-maroon hover:bg-ivory-dark/75",
        )}
      >
        <div className="grid size-12 place-items-center border border-gold/60 bg-maroon text-gold-200 shadow-sm">
          {pending ? (
            <Loader2 className="size-6 animate-spin" aria-hidden />
          ) : (
            <FileSpreadsheet className="size-6" aria-hidden />
          )}
        </div>
        <span className="font-heading text-sm font-semibold tracking-wider text-maroon uppercase">
          {selectedFile ? selectedFile.name : "Drop or Choose Excel (.xlsx) or CSV (.csv) File"}
        </span>
        <span className="max-w-md text-xs leading-relaxed text-ink-soft">
          Upload a styled Royal Excel workbook (<strong>.xlsx</strong>) or CSV file up to <strong>4 MB</strong> (2,000 rows max). Live pieces appear on your storefront immediately after import.
        </span>
        <span className="mt-1 inline-flex items-center gap-1.5 border border-gold/50 bg-white px-3 py-1 text-xs font-semibold text-maroon">
          <FileUp className="size-3.5" aria-hidden /> Browse spreadsheet
        </span>
        <input
          type="file"
          accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0] ?? null;
            runPreview(f, autoPublish);
            e.target.value = "";
          }}
        />
      </label>

      {/* Publish option */}
      <div className="flex flex-wrap items-center justify-between gap-4 border border-gold/35 bg-ivory-dark/40 px-4 py-3">
        <Checkbox
          label="Publish valid products that have images directly as LIVE on the website"
          checked={autoPublish}
          onChange={(e) => {
            const next = e.target.checked;
            setAutoPublish(next);
            if (selectedFile) runPreview(selectedFile, next);
          }}
        />
        <button
          type="button"
          onClick={() => setShowMediaHelper((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-maroon uppercase hover:text-kumkum"
        >
          <ImagePlus className="size-4 text-gold-text" aria-hidden />
          {showMediaHelper ? "Hide Image URL Helper" : "Upload Photos / Get Image URLs"}
        </button>
      </div>

      {/* Quick Image URL Helper for Excel preparation */}
      {showMediaHelper && (
        <div className="space-y-3 border border-gold/45 bg-ivory p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-heading text-xs font-semibold tracking-wider text-maroon uppercase">
                Photo Uploader for Excel <code>images</code> Column
              </p>
              <p className="text-xs text-ink-soft">
                Upload piece photos here or pick from gallery, then copy the URL into your spreadsheet&apos;s <code>images</code> cell (separate multiple URLs with <code>|</code>).
              </p>
            </div>
            {helperImages.length > 1 && (
              <Btn
                variant="outline"
                onClick={() => copyText(helperImages.map((i) => i.url).join("|"))}
                className="h-8 px-3 text-xs"
              >
                {copiedUrl === helperImages.map((i) => i.url).join("|") ? (
                  <>
                    <Check className="size-3.5 text-emerald" /> Copied all ({helperImages.length})
                  </>
                ) : (
                  <>
                    <Copy className="size-3.5" /> Copy all joined with |
                  </>
                )}
              </Btn>
            )}
          </div>
          <ImageUploader value={helperImages} onChange={setHelperImages} library />
          {helperImages.length > 0 && (
            <ul className="space-y-1.5 border-t border-gold/25 pt-3">
              {helperImages.map((img) => (
                <li key={img.url} className="flex flex-wrap items-center justify-between gap-2 bg-white px-3 py-1.5 text-xs border border-line">
                  <code className="truncate font-mono text-ink">{img.url}</code>
                  <button
                    type="button"
                    onClick={() => copyText(img.url)}
                    className="inline-flex shrink-0 items-center gap-1 font-semibold text-maroon hover:text-kumkum"
                  >
                    {copiedUrl === img.url ? <Check className="size-3.5 text-emerald" /> : <Copy className="size-3.5" />}
                    {copiedUrl === img.url ? "Copied" : "Copy URL"}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {pending && (
        <p className="flex items-center gap-2 text-sm text-maroon">
          <Loader2 className="size-4 animate-spin" aria-hidden /> Validating spreadsheet rows against live catalog rules…
        </p>
      )}

      {done && (
        <Notice>
          <div className="space-y-2">
            <p className="font-semibold text-maroon">
              Bulk import completed: {done.created} new added, {done.updated} updated, {done.liveCount} published LIVE on the storefront
              {done.skipped ? `, ${done.skipped} skipped due to errors` : ""}.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <BtnLink href="/admin/products" variant="primary" className="min-h-9 px-4 text-xs">
                View in Products
              </BtnLink>
              <Link
                href="/en/shop"
                target="_blank"
                className="inline-flex min-h-9 items-center gap-1.5 border border-gold/60 bg-white px-3.5 text-xs font-semibold text-maroon hover:border-maroon"
              >
                <ExternalLink className="size-3.5" /> View Live Website
              </Link>
            </div>
          </div>
        </Notice>
      )}

      {preview && !preview.ok && <Notice kind="error">{preview.error}</Notice>}

      {preview?.ok && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4 border border-gold/45 bg-ivory-dark/60 px-4 py-3.5">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              <span>
                <strong className="text-maroon">{validRows.length}</strong> ready ({newCount} new, {updateCount} updates)
              </span>
              <span className="inline-flex items-center gap-1 text-emerald font-medium">
                <Sparkles className="size-3.5" /> {liveReadyCount} LIVE on website
              </span>
              {badRows > 0 && (
                <span className="font-semibold text-kumkum">{badRows} row(s) with errors (will be skipped)</span>
              )}
            </div>
            <Btn onClick={confirmImport} disabled={pending || validRows.length === 0}>
              {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
              Import {validRows.length} Product{validRows.length === 1 ? "" : "s"}
            </Btn>
          </div>

          <div className="overflow-x-auto border border-gold/40">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="border-b border-gold/40 bg-ivory-dark/75">
                <tr>
                  <Th>Row</Th>
                  <Th>Action</Th>
                  <Th>SKU</Th>
                  <Th>Product Name</Th>
                  <Th>Category</Th>
                  <Th>Purity · Net Wt</Th>
                  <Th>Images</Th>
                  <Th>Storefront</Th>
                  <Th>Validation</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gold/25 bg-white">
                {rows.map((r) => (
                  <tr key={r.line} className={r.errors.length ? "bg-kumkum/[0.03] align-top" : "align-top hover:bg-ivory/70"}>
                    <Td className="font-mono text-xs text-ink-soft tabular-nums">{r.line}</Td>
                    <Td>
                      <Badge tone={r.action === "create" ? "green" : "gold"}>
                        {r.action === "create" ? "New" : "Update"}
                      </Badge>
                    </Td>
                    <Td className="font-mono text-xs whitespace-nowrap font-semibold text-maroon">{r.sku || "—"}</Td>
                    <Td className="font-medium text-ink">{r.name || "—"}</Td>
                    <Td className="text-xs text-ink-soft">{r.category}</Td>
                    <Td className="text-xs whitespace-nowrap text-ink-soft tabular-nums">
                      {r.purity} · {r.netWeight} g
                    </Td>
                    <Td className="text-xs tabular-nums">{r.imageCount}</Td>
                    <Td>
                      <Badge tone={r.status === "LIVE" ? "green" : r.status === "DRAFT" ? "gold" : "neutral"}>
                        {r.status}
                      </Badge>
                    </Td>
                    <Td>
                      {r.errors.length ? (
                        <ul className="list-disc space-y-0.5 pl-4 text-xs font-medium text-kumkum">
                          {r.errors.map((e, i) => (
                            <li key={i}>{e}</li>
                          ))}
                        </ul>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald">
                          <Check className="size-3.5" aria-hidden /> Ready
                        </span>
                      )}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
