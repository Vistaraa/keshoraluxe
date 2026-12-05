import type { Metadata } from "next";
import Image from "next/image";
import { Card, PageTitle } from "@/components/admin/ui";
import { SiteMediaForm } from "@/components/admin/SiteMediaForm";
import { requireAdmin } from "@/lib/admin/auth";
import { MEDIA_GROUPS, MEDIA_LIBRARY, MEDIA_VIDEOS } from "@/lib/media-library";
import { getSiteMedia } from "@/lib/site-media";

export const metadata: Metadata = { title: "Site photos & video" };

export default async function SiteMediaPage() {
  await requireAdmin("content");
  const media = await getSiteMedia();

  return (
    <>
      <PageTitle
        title="Site photos & video"
        subtitle="Photos and background videos on fixed pages. Hero slides are in Hero banners; category and collection photos are on their own pages."
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <Card title="Pages">
          <SiteMediaForm initial={media} />
        </Card>
        <Card title="Built-in library">
          <p className="text-sm text-ink-soft">
            {MEDIA_LIBRARY.length} photos and {MEDIA_VIDEOS.length} videos, ready in every image field via <strong>Choose from library</strong>. Free-licence stock from{" "}
            <a href="https://www.pexels.com/license/" target="_blank" rel="noopener noreferrer" className="text-maroon underline">
              Pexels
            </a>{" "}
            — fine for banners and pages. Product photos must show your own pieces. 4K originals: the <code>media-library</code> folder.
          </p>
          <div className="mt-4 space-y-4">
            {Object.entries(MEDIA_GROUPS).map(([g, label]) => {
              const items = MEDIA_LIBRARY.filter((m) => m.group === g);
              return (
                <div key={g}>
                  <p className="text-xs font-semibold tracking-wide text-ink-soft uppercase">
                    {label} · {items.length}
                  </p>
                  <ul className="mt-1.5 grid grid-cols-5 gap-1.5">
                    {items.map((m) => (
                      <li key={m.src} className="relative aspect-square overflow-hidden border border-gold/30 bg-ivory" title={m.label}>
                        <Image src={m.src} alt={m.label} fill sizes="70px" className="object-cover" />
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </>
  );
}
