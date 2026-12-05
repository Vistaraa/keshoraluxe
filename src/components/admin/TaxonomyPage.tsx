import Image from "next/image";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Badge, BtnLink, Card, Notice, PageTitle, Td, Th } from "@/components/admin/ui";
import { TaxonomyForm, type TaxonomyValues } from "@/components/admin/TaxonomyForm";
import type { ActionResult } from "@/components/admin/ui";
import { cn } from "@/lib/cn";

export interface TaxonomyRow extends TaxonomyValues {
  id: string;
  products: number;
}

const blank = (sortOrder: number): TaxonomyValues => ({
  slug: "",
  name: { en: "", gu: "", hi: "" },
  description: { en: "", gu: "", hi: "" },
  image: "",
  banner: "",
  sortOrder,
  isActive: true,
  isFeatured: false,
});

/** List + edit layout shared by Categories and Collections. */
export function TaxonomyPage({
  kind,
  title,
  subtitle,
  rows,
  editId,
  flags,
  save,
  remove,
}: {
  kind: "category" | "collection";
  title: string;
  subtitle: string;
  rows: TaxonomyRow[];
  editId?: string;
  flags: { saved?: string; deleted?: string };
  save: (prev: ActionResult | null, form: FormData) => Promise<ActionResult>;
  remove: (id: string) => Promise<ActionResult>;
}) {
  const basePath = kind === "category" ? "/admin/categories" : "/admin/collections";
  const editing = rows.find((r) => r.id === editId);
  const nextSort = rows.reduce((m, r) => Math.max(m, r.sortOrder), -1) + 1;

  return (
    <>
      <PageTitle
        title={title}
        subtitle={subtitle}
        actions={
          editing && (
            <BtnLink href={basePath} variant="outline">
              <Plus className="size-4" /> New {kind}
            </BtnLink>
          )
        }
      />
      {(flags.saved || flags.deleted) && (
        <div className="mb-4">
          <Notice>{flags.deleted ? `${kind === "category" ? "Category" : "Collection"} deleted.` : "Saved."}</Notice>
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
        <Card>
          {rows.length === 0 ? (
            <p className="py-8 text-center text-sm text-ink-soft">Nothing here yet — create the first one.</p>
          ) : (
            <>
              <ul className="divide-y divide-line sm:hidden">
                {rows.map((r) => (
                  <li key={r.id} className={cn("py-3 first:pt-0 last:pb-0", r.id === editId && "bg-sandal/40 -mx-2 px-2 rounded")}>
                    <Link href={`${basePath}?edit=${r.id}`} className="flex items-center gap-3">
                      <span className="relative size-11 shrink-0 overflow-hidden rounded border border-line bg-ivory">
                        {r.image && <Image src={r.image} alt="" fill sizes="44px" unoptimized={r.image.endsWith(".svg")} className="object-cover" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold text-maroon">{r.name.en}</span>
                        <span className="block truncate text-xs text-ink-soft">
                          /{r.slug} · {r.products} items
                        </span>
                      </span>
                      <span className="flex shrink-0 flex-col items-end gap-1">
                        <Badge tone={r.isActive ? "green" : "neutral"}>{r.isActive ? "visible" : "hidden"}</Badge>
                        {r.isFeatured && <Badge tone="gold">featured</Badge>}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="-mx-5 hidden overflow-x-auto sm:-mx-6 sm:block">
              <table className="w-full text-sm">
                <thead className="border-b border-line">
                  <tr>
                    <Th>Name</Th>
                    <Th className="text-right">Products</Th>
                    <Th className="text-right">Order</Th>
                    <Th>Status</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.map((r) => (
                    <tr key={r.id} className={cn("hover:bg-ivory/50", r.id === editId && "bg-sandal/40")}>
                      <Td>
                        <Link href={`${basePath}?edit=${r.id}`} className="flex items-center gap-3">
                          <span className="relative size-10 shrink-0 overflow-hidden rounded border border-line bg-ivory">
                            {r.image && <Image src={r.image} alt="" fill sizes="40px" unoptimized={r.image.endsWith(".svg")} className="object-cover" />}
                          </span>
                          <span>
                            <span className="block font-semibold text-maroon hover:underline">{r.name.en}</span>
                            <span className="text-xs text-ink-soft">
                              /{r.slug}
                              {(!r.name.gu || !r.name.hi) && " · translation missing"}
                            </span>
                          </span>
                        </Link>
                      </Td>
                      <Td className="text-right tabular-nums">{r.products}</Td>
                      <Td className="text-right tabular-nums text-ink-soft">{r.sortOrder}</Td>
                      <Td>
                        <span className="flex flex-wrap gap-1">
                          <Badge tone={r.isActive ? "green" : "neutral"}>{r.isActive ? "visible" : "hidden"}</Badge>
                          {r.isFeatured && <Badge tone="gold">featured</Badge>}
                        </span>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
        </Card>
        <Card title={editing ? `Edit ${kind}` : `New ${kind}`} className={cn("lg:sticky lg:top-16 lg:self-start", editing && "order-first lg:order-last")}>
          <TaxonomyForm
            key={editing?.id ?? "new"}
            kind={kind}
            initial={editing ?? blank(nextSort)}
            save={save}
            remove={remove}
            basePath={basePath}
          />
        </Card>
      </div>
    </>
  );
}
