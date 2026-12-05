"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Copy, ExternalLink, Loader2, Plus, Trash2 } from "lucide-react";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { ProductVideoUploader } from "@/components/admin/ProductVideoUploader";
import { SpinAndModelUploader } from "@/components/admin/SpinAndModelUploader";
import { LangTabs, type Lang } from "@/components/admin/LangTabs";
import { Btn, Card, Checkbox, Field, Input, Notice, Select, Textarea, btnCls, type ActionResult } from "@/components/admin/ui";
import { calculatePrice, formatINR, PURITY_LABEL, type RateTable } from "@/lib/pricing";
import { deleteProduct, duplicateProduct, saveProduct } from "./actions";
import type { ProductFormValues, Stone, Translation } from "./form-values";
import { OCCASIONS, STONE_TYPES, type ProductInput } from "./schema";

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

const OCCASION_LABEL: Record<string, string> = { wedding: "Wedding", engagement: "Engagement", festive: "Festive", daily: "Daily wear", gifting: "Gifting" };

const FIELD_LABEL: Record<string, string> = {
  "translations.en.name": "English product name",
  categoryId: "Category",
  sku: "SKU",
  slug: "URL slug",
  grossWeight: "Gross weight (g)",
  netWeight: "Net weight (g)",
  huid: "HUID",
  dimensions: "Dimensions",
  purity: "Purity",
  pricingMode: "Pricing mode",
  fixedPrice: "Fixed price ₹",
  makingType: "Making type",
  makingValue: "Making value",
  otherCharges: "Hallmark & other ₹",
  stock: "Stock",
  images: "Product images",
  videos: "Piece videos",
  videoUrl: "Piece video URL",
  spinFrames: "360° turntable frames",
  model3dUrl: "3D CAD model (.glb)",
};

function labelForField(key: string): string {
  if (FIELD_LABEL[key]) return FIELD_LABEL[key];
  const stone = key.match(/^stones\.(\d+)\.(.+)$/);
  if (stone) return `Stone row ${Number(stone[1]) + 1} (${stone[2]})`;
  return key;
}

export function ProductForm({
  initial,
  categories,
  collections,
  rates,
  gstRate,
  canDelete,
}: {
  initial: ProductFormValues;
  categories: { id: string; name: string; makingType: string | null; makingValue: number | null }[];
  collections: { id: string; name: string }[];
  rates: RateTable;
  gstRate: number;
  canDelete: boolean;
}) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [slugTouched, setSlugTouched] = useState(!!initial.id);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, start] = useTransition();
  const errors = result && !result.ok ? (result.fields ?? {}) : {};
  const err = (k: string) => errors[k];

  const set = <K extends keyof ProductFormValues>(k: K, val: ProductFormValues[K]) => setV((p) => ({ ...p, [k]: val }));
  const setT = (lang: Lang, k: keyof Translation, val: string) =>
    setV((p) => {
      const next = { ...p, translations: { ...p.translations, [lang]: { ...p.translations[lang], [k]: val } } };
      if (lang === "en" && k === "name" && !slugTouched) next.slug = slugify(val);
      return next;
    });
  const setStone = (i: number, k: keyof Stone, val: string) => set("stones", v.stones.map((s, j) => (j === i ? { ...s, [k]: val } : s)));

  // Live price preview with today's rates.
  const preview = useMemo(() => {
    try {
      return calculatePrice(
        {
          pricingMode: v.pricingMode,
          purity: v.purity,
          netWeight: Number(v.netWeight) || 0,
          makingType: v.makingType || null,
          makingValue: v.makingValue === "" ? null : Number(v.makingValue),
          otherCharges: Number(v.otherCharges) || 0,
          fixedPrice: v.fixedPrice === "" ? null : Number(v.fixedPrice),
          stones: v.stones.map((s) => ({ price: Number(s.price) || 0 })),
        },
        rates,
        { gstRate },
      );
    } catch (e) {
      return e instanceof Error ? e.message : "—";
    }
  }, [v, rates, gstRate]);

  const missing = (["gu", "hi"] as const).filter((l) => !v.translations[l].name);

  function submit(status?: ProductFormValues["status"]) {
    const payload = { ...v, ...(status ? { status } : {}) };
    start(async () => {
      const res = await saveProduct(payload as unknown as ProductInput);
      setResult(res);
      if (res.ok) {
        if (status) set("status", status);
        if (!v.id && res.id) router.replace(`/admin/products/${res.id}?created=1`);
        else router.refresh();
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  const category = categories.find((c) => c.id === v.categoryId);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="space-y-6"
    >
      {result &&
        (result.ok ? (
          <Notice>{result.message}</Notice>
        ) : (
          <Notice kind="error">
            <p className="font-semibold">{result.error}</p>
            {result.fields && Object.keys(result.fields).length > 0 && (
              <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-xs">
                {Object.entries(result.fields).map(([k, msg]) => (
                  <li key={k}>
                    <span className="font-semibold">{labelForField(k)}:</span> {msg}
                  </li>
                ))}
              </ul>
            )}
          </Notice>
        ))}

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        {/* ── main column ── */}
        <div className="space-y-6">
          <Card title="Name & description">
            <LangTabs missing={missing}>
              {(lang) => (
                <>
                  <Field label="Product name" error={err(`translations.${lang}.name`)} hint={lang !== "en" ? "Leave empty to show the English name" : undefined}>
                    <Input value={v.translations[lang].name} onChange={(e) => setT(lang, "name", e.target.value)} lang={lang} />
                  </Field>
                  <Field label="Tagline" hint="One short line under the name">
                    <Input value={v.translations[lang].tagline} onChange={(e) => setT(lang, "tagline", e.target.value)} lang={lang} />
                  </Field>
                  <Field label="Description">
                    <Textarea rows={4} value={v.translations[lang].description} onChange={(e) => setT(lang, "description", e.target.value)} lang={lang} />
                  </Field>
                  <Field label="Karigar's note" hint="Optional craft note shown as a quote">
                    <Textarea rows={2} value={v.translations[lang].karigarNote} onChange={(e) => setT(lang, "karigarNote", e.target.value)} lang={lang} />
                  </Field>
                  <details className="rounded-md border border-line p-3">
                    <summary className="cursor-pointer text-sm font-semibold text-maroon">SEO (Google title & description)</summary>
                    <div className="mt-3 space-y-3">
                      <Field label={`SEO title (${v.translations[lang].seoTitle.length}/70)`}>
                        <Input maxLength={70} value={v.translations[lang].seoTitle} onChange={(e) => setT(lang, "seoTitle", e.target.value)} />
                      </Field>
                      <Field label={`SEO description (${v.translations[lang].seoDesc.length}/170)`}>
                        <Textarea maxLength={170} rows={2} value={v.translations[lang].seoDesc} onChange={(e) => setT(lang, "seoDesc", e.target.value)} />
                      </Field>
                    </div>
                  </details>
                </>
              )}
            </LangTabs>
          </Card>

          <Card title="Images & Video">
            <ImageUploader library={false} value={v.images} onChange={(images) => set("images", images.map((i) => ({ url: i.url, alt: i.alt ?? "" })))} />
            {err("images") && <p className="mt-2 text-sm text-kumkum">{err("images")}</p>}
            <div className="mt-5 border-t border-gold/25 pt-4">
              <ProductVideoUploader
                value={v.videos}
                onChange={(videos) => setV((p) => ({ ...p, videos, videoUrl: videos[0] ?? "" }))}
              />
              {(err("videos") || err("videoUrl")) && (
                <p className="mt-1.5 text-xs font-medium text-kumkum">{err("videos") ?? err("videoUrl")}</p>
              )}
            </div>
            <div className="mt-5 border-t border-gold/25 pt-4">
              <SpinAndModelUploader
                spinFrames={v.spinFrames}
                onChangeFrames={(spinFrames) => set("spinFrames", spinFrames)}
                model3dUrl={v.model3dUrl}
                onChangeModel3dUrl={(model3dUrl) => set("model3dUrl", model3dUrl)}
              />
              {(err("spinFrames") || err("model3dUrl")) && (
                <p className="mt-1.5 text-xs font-medium text-kumkum">{err("spinFrames") ?? err("model3dUrl")}</p>
              )}
            </div>
          </Card>

          <Card title="Metal & weight">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Purity" error={err("purity")}>
                <Select value={v.purity} onChange={(e) => set("purity", e.target.value as ProductFormValues["purity"])}>
                  {Object.entries(PURITY_LABEL).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                      {rates[k as keyof RateTable] ? ` — ${formatINR(rates[k as keyof RateTable]!)}/g` : " — no rate set"}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Metal colour">
                <Select value={v.metalColour} onChange={(e) => set("metalColour", e.target.value as ProductFormValues["metalColour"])}>
                  <option value="YELLOW">Yellow</option>
                  <option value="ROSE">Rose</option>
                  <option value="WHITE">White</option>
                  <option value="TWO_TONE">Two-tone</option>
                </Select>
              </Field>
              <Field label="Gross weight (g)" error={err("grossWeight")} hint="Total weight including stones">
                <Input inputMode="decimal" value={v.grossWeight} onChange={(e) => set("grossWeight", e.target.value)} />
              </Field>
              <Field label="Net weight (g)" error={err("netWeight")} hint="Metal only — used for the price">
                <Input inputMode="decimal" value={v.netWeight} onChange={(e) => set("netWeight", e.target.value)} />
              </Field>
              <Field label="HUID" error={err("huid")} hint="6-character hallmark ID">
                <Input value={v.huid} maxLength={6} onChange={(e) => set("huid", e.target.value.toUpperCase())} />
              </Field>
              <Field label="Dimensions" error={err("dimensions")}>
                <Input value={v.dimensions} onChange={(e) => set("dimensions", e.target.value)} placeholder="e.g. 5.2 cm drop" />
              </Field>
            </div>
          </Card>

          <Card
            title="Stones"
            actions={
              <Btn
                variant="outline"
                className="h-8 px-3 text-xs"
                onClick={() => set("stones", [...v.stones, { type: "KUNDAN", name: "", count: "1", carat: "", price: "", clarity: "", colour: "", certNo: "" }])}
              >
                <Plus className="size-3.5" /> Add stone
              </Btn>
            }
          >
            {v.stones.length === 0 ? (
              <p className="text-sm text-ink-soft">No stones. Add rows for diamonds, polki, kundan, pearls…</p>
            ) : (
              <div className="space-y-3">
                {v.stones.map((s, i) => (
                  <div key={i} className="grid grid-cols-2 gap-3 rounded-md border border-line bg-ivory/40 p-3 sm:grid-cols-[1.2fr_1.4fr_.7fr_.8fr_1fr_auto]">
                    <Field label="Type">
                      <Select value={s.type} onChange={(e) => setStone(i, "type", e.target.value)}>
                        {STONE_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t.charAt(0) + t.slice(1).toLowerCase()}
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <Field label="Name / detail">
                      <Input value={s.name} onChange={(e) => setStone(i, "name", e.target.value)} placeholder="optional" />
                    </Field>
                    <Field label="Pcs" error={err(`stones.${i}.count`)}>
                      <Input inputMode="numeric" value={s.count} onChange={(e) => setStone(i, "count", e.target.value)} />
                    </Field>
                    <Field label="Carat" error={err(`stones.${i}.carat`)}>
                      <Input inputMode="decimal" value={s.carat} onChange={(e) => setStone(i, "carat", e.target.value)} />
                    </Field>
                    <Field label="Price ₹ (total)" error={err(`stones.${i}.price`)}>
                      <Input inputMode="decimal" value={s.price} onChange={(e) => setStone(i, "price", e.target.value)} />
                    </Field>
                    <button
                      type="button"
                      onClick={() => set("stones", v.stones.filter((_, j) => j !== i))}
                      className="self-end justify-self-end rounded-md p-2 text-kumkum hover:bg-kumkum/10"
                      aria-label="Remove stone"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* ── side column ── */}
        <div className="space-y-6">
          <Card title="Publish">
            <Field label="Status">
              <Select value={v.status} onChange={(e) => set("status", e.target.value as ProductFormValues["status"])}>
                <option value="DRAFT">Draft — hidden</option>
                <option value="LIVE">Live — visible on website</option>
                <option value="ARCHIVED">Archived</option>
              </Select>
            </Field>
            <div className="mt-4 grid gap-2">
              <button type="submit" disabled={pending} className={btnCls("primary")}>
                {pending && <Loader2 className="size-4 animate-spin" />} Save
              </button>
              {v.status !== "LIVE" && (
                <Btn variant="gold" disabled={pending} onClick={() => submit("LIVE")}>
                  Save & publish
                </Btn>
              )}
            </div>
            {v.id && (
              <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-line pt-4 text-sm">
                {initial.status === "LIVE" && (
                  <a href={`/product/${initial.slug}`} target="_blank" className="inline-flex items-center gap-1 text-maroon hover:underline">
                    <ExternalLink className="size-3.5" /> View
                  </a>
                )}
                <button type="button" onClick={() => start(() => duplicateProduct(v.id!))} className="inline-flex items-center gap-1 text-maroon hover:underline">
                  <Copy className="size-3.5" /> Duplicate
                </button>
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!confirm("Delete this product? This cannot be undone.")) return;
                      start(async () => {
                        const res = await deleteProduct(v.id!);
                        if (res.ok) router.push("/admin/products?deleted=1");
                        else setResult(res);
                      });
                    }}
                    className="inline-flex items-center gap-1 text-kumkum hover:underline"
                  >
                    <Trash2 className="size-3.5" /> Delete
                  </button>
                )}
              </div>
            )}
          </Card>

          <Card title="Price">
            <Field label="Pricing" error={err("pricingMode")}>
              <Select value={v.pricingMode} onChange={(e) => set("pricingMode", e.target.value as ProductFormValues["pricingMode"])}>
                <option value="GOLD_RATE">Today&apos;s metal rate</option>
                <option value="FIXED">Fixed price (incl. GST)</option>
                <option value="ON_REQUEST">Price on request</option>
              </Select>
            </Field>
            {v.pricingMode === "FIXED" && (
              <Field label="Fixed price ₹ (incl. GST)" className="mt-4" error={err("fixedPrice")}>
                <Input inputMode="decimal" value={v.fixedPrice} onChange={(e) => set("fixedPrice", e.target.value)} />
              </Field>
            )}
            {v.pricingMode === "GOLD_RATE" && (
              <div className="mt-4 grid grid-cols-2 gap-3">
                <Field label="Making type" error={err("makingType")}>
                  <Select value={v.makingType} onChange={(e) => set("makingType", e.target.value as ProductFormValues["makingType"])}>
                    <option value="">None</option>
                    <option value="PER_GRAM">₹ per gram</option>
                    <option value="PERCENT">% of metal</option>
                    <option value="FIXED">Fixed ₹</option>
                  </Select>
                </Field>
                <Field label="Making value" error={err("makingValue")}>
                  <Input inputMode="decimal" value={v.makingValue} onChange={(e) => set("makingValue", e.target.value)} />
                </Field>
                {category?.makingType && v.makingType === "" && (
                  <button
                    type="button"
                    className="col-span-2 text-left text-xs text-maroon underline"
                    onClick={() => setV((p) => ({ ...p, makingType: category.makingType as ProductFormValues["makingType"], makingValue: String(category.makingValue ?? "") }))}
                  >
                    Use category default ({category.makingType === "PERCENT" ? `${category.makingValue}%` : `₹${category.makingValue}${category.makingType === "PER_GRAM" ? "/g" : ""}`})
                  </button>
                )}
                <Field label="Hallmark & other ₹" className="col-span-2" error={err("otherCharges")}>
                  <Input inputMode="decimal" value={v.otherCharges} onChange={(e) => set("otherCharges", e.target.value)} />
                </Field>
              </div>
            )}
            <div className="mt-5 rounded-md bg-sandal/50 p-4 text-sm">
              {v.pricingMode === "ON_REQUEST" ? (
                <p className="text-ink-soft">Shown as “Price on request” with a WhatsApp button.</p>
              ) : typeof preview === "string" ? (
                <p className="text-kumkum">{preview}</p>
              ) : preview ? (
                <dl className="space-y-1">
                  {preview.mode === "GOLD_RATE" && (
                    <>
                      <Row k={`Metal (${v.netWeight || 0} g × ${formatINR(preview.ratePerGram)})`} v={preview.metal} />
                      <Row k="Making" v={preview.making} />
                      <Row k="Stones" v={preview.stones} />
                      <Row k="Other" v={preview.other} />
                    </>
                  )}
                  <Row k={`GST ${preview.gstRate * 100}%`} v={preview.gst} />
                  <div className="flex justify-between border-t border-gold/40 pt-2 font-heading text-base font-semibold text-kumkum">
                    <dt>Price today</dt>
                    <dd>{formatINR(preview.total)}</dd>
                  </div>
                </dl>
              ) : null}
            </div>
          </Card>

          <Card title="Organise">
            <div className="space-y-4">
              <Field label="Category" error={err("categoryId")}>
                <Select value={v.categoryId} onChange={(e) => set("categoryId", e.target.value)}>
                  <option value="">Choose…</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <fieldset>
                <legend className="mb-2 text-xs font-semibold tracking-wide text-ink-soft uppercase">Collections</legend>
                <div className="grid gap-1.5">
                  {collections.map((c) => (
                    <Checkbox
                      key={c.id}
                      label={c.name}
                      checked={v.collectionIds.includes(c.id)}
                      onChange={(e) => set("collectionIds", e.target.checked ? [...v.collectionIds, c.id] : v.collectionIds.filter((x) => x !== c.id))}
                    />
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-2 text-xs font-semibold tracking-wide text-ink-soft uppercase">Occasions</legend>
                <div className="grid grid-cols-2 gap-1.5">
                  {OCCASIONS.map((o) => (
                    <Checkbox
                      key={o}
                      label={OCCASION_LABEL[o]}
                      checked={v.occasions.includes(o)}
                      onChange={(e) => set("occasions", e.target.checked ? [...v.occasions, o] : v.occasions.filter((x) => x !== o))}
                    />
                  ))}
                </div>
              </fieldset>
              <Field label="For">
                <Select value={v.gender} onChange={(e) => set("gender", e.target.value as ProductFormValues["gender"])}>
                  <option value="WOMEN">Women</option>
                  <option value="MEN">Men</option>
                  <option value="KIDS">Kids</option>
                  <option value="UNISEX">Unisex</option>
                </Select>
              </Field>
              <Field label="Search tags" error={err("tags")} hint="Comma separated, e.g. choker, kundan, rani haar">
                <Input value={v.tags} onChange={(e) => set("tags", e.target.value)} />
              </Field>
            </div>
          </Card>

          <Card title="Inventory & badges">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <Field label="SKU" error={err("sku")}>
                  <Input value={v.sku} onChange={(e) => set("sku", e.target.value.toUpperCase())} placeholder="KL-NK-001" />
                </Field>
                <Field label="Stock" error={err("stock")} hint="0 = made to order">
                  <Input inputMode="numeric" value={v.stock} onChange={(e) => set("stock", e.target.value)} />
                </Field>
              </div>
              <Field label="URL slug" error={err("slug")} hint={`/product/${v.slug || "…"}`}>
                <Input
                  value={v.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    set("slug", e.target.value);
                  }}
                />
              </Field>
              <div className="grid gap-1.5">
                <Checkbox label="New arrival" checked={v.isNewArrival} onChange={(e) => set("isNewArrival", e.target.checked)} />
                <Checkbox label="Bestseller" checked={v.isBestseller} onChange={(e) => set("isBestseller", e.target.checked)} />
                <Checkbox label="Featured (shown first)" checked={v.isFeatured} onChange={(e) => set("isFeatured", e.target.checked)} />
              </div>
            </div>
          </Card>
        </div>
      </div>
    </form>
  );
}

function Row({ k, v }: { k: string; v: number }) {
  if (!v) return null;
  return (
    <div className="flex justify-between gap-3 text-ink-soft">
      <dt>{k}</dt>
      <dd className="tabular-nums">{formatINR(v, true)}</dd>
    </div>
  );
}
