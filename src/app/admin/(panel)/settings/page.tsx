import type { Metadata } from "next";
import { PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { getGstRate } from "@/lib/catalog";
import { getStoreSettings } from "@/lib/settings";
import { SettingsForm } from "./SettingsForm";

export const metadata: Metadata = { title: "Store settings" };

export default async function SettingsPage() {
  await requireAdmin("settings");
  const [store, gstRate] = await Promise.all([getStoreSettings(), getGstRate()]);
  return (
    <>
      <PageTitle title="Store settings" subtitle="Contact details, address and tax information shown across the website." />
      <SettingsForm store={store} gstPercent={Math.round(gstRate * 10000) / 100} />
    </>
  );
}
