import type { Metadata } from "next";
import { TaxonomyPage } from "@/components/admin/TaxonomyPage";
import { requireAdmin } from "@/lib/admin/auth";
import { deleteCategory, saveCategory } from "@/lib/admin/taxonomy";
import { tx } from "@/lib/catalog";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Categories" };

export default async function CategoriesPage({ searchParams }: { searchParams: Promise<{ edit?: string; saved?: string; deleted?: string }> }) {
  await requireAdmin("catalog");
  const sp = await searchParams;
  const rows = await db.category.findMany({
    orderBy: { sortOrder: "asc" },
    include: { makingRule: true, _count: { select: { products: true } } },
  });
  return (
    <TaxonomyPage
      kind="category"
      title="Categories"
      subtitle="The main jewellery types in the menu — necklaces, earrings, bangles…"
      editId={sp.edit}
      flags={sp}
      save={saveCategory}
      remove={deleteCategory}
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
        makingType: c.makingRule?.type ?? "",
        makingValue: c.makingRule ? String(c.makingRule.value) : "",
        products: c._count.products,
      }))}
    />
  );
}
