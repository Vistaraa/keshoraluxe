import type { Metadata } from "next";
import { TaxonomyPage } from "@/components/admin/TaxonomyPage";
import { requireAdmin } from "@/lib/admin/auth";
import { deleteCollection, saveCollection } from "@/lib/admin/taxonomy";
import { tx } from "@/lib/catalog";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Collections" };

export default async function CollectionsPage({ searchParams }: { searchParams: Promise<{ edit?: string; saved?: string; deleted?: string }> }) {
  await requireAdmin("catalog");
  const sp = await searchParams;
  const rows = await db.collection.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { products: true } } } });
  return (
    <TaxonomyPage
      kind="collection"
      title="Collections"
      subtitle="Curated groups like Rajwadi Bridal or Temple Gold. A product can be in several."
      editId={sp.edit}
      flags={sp}
      save={saveCollection}
      remove={deleteCollection}
      rows={rows.map((c) => ({
        id: c.id,
        slug: c.slug,
        name: { en: tx(c.name, "en"), gu: (c.name as Record<string, string>).gu ?? "", hi: (c.name as Record<string, string>).hi ?? "" },
        description: {
          en: tx(c.description, "en"),
          gu: (c.description as Record<string, string> | null)?.gu ?? "",
          hi: (c.description as Record<string, string> | null)?.hi ?? "",
        },
        image: c.image ?? "",
        banner: c.banner ?? "",
        sortOrder: c.sortOrder,
        isActive: c.isActive,
        isFeatured: c.isFeatured,
        products: c._count.products,
      }))}
    />
  );
}
