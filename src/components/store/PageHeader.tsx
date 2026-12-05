import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { jsonLd, localizedPath, SITE_URL } from "@/lib/seo";
import { ChevronRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { ArchFrame, CornerFlourish, OrnamentDivider } from "@/components/royal";
import { BgVideo } from "./BgVideo";
import { isDirectImageSrc, sizedImageSrc } from "@/lib/images";
import { cn } from "@/lib/cn";

export interface Crumb {
  label: string;
  href?: string;
}

export async function Breadcrumbs({ items, className, light }: { items: Crumb[]; className?: string; light?: boolean }) {
  const [tNav, locale] = await Promise.all([getTranslations("Nav"), getLocale()]);
  const all: Crumb[] = [{ label: tNav("home"), href: "/" }, ...items];
  const ld = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: all.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.label,
      ...(c.href && { item: `${SITE_URL}${localizedPath(locale, c.href)}` }),
    })),
  };
  return (
    <nav aria-label="Breadcrumb" className={cn("text-xs", light ? "text-ivory/75" : "text-ink-soft", className)}>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(ld)} />
      <ol className="flex flex-wrap items-center gap-1.5">
        {all.map((c, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight className={cn("size-3", light ? "text-gold-300" : "text-gold-600")} aria-hidden />}
            {c.href && i < all.length - 1 ? (
              <Link href={c.href} className={light ? "hover:text-gold-200" : "hover:text-kumkum"}>
                {c.label}
              </Link>
            ) : (
              <span aria-current={i === all.length - 1 ? "page" : undefined} className={light ? "text-gold-100" : "text-maroon"}>
                {c.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/**
 * Editorial page header: breadcrumbs, big title, optional arch image on the right.
 * With a wide `banner` photo (and optional `video`), it becomes a full-width cinematic header.
 */
export async function PageHeader({
  eyebrow,
  title,
  subtitle,
  crumbs,
  image,
  banner,
  video,
  children,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  crumbs: Crumb[];
  image?: string | null;
  banner?: string | null;
  video?: string | null;
  children?: React.ReactNode;
}) {
  if (banner)
    return (
      <header className="relative isolate overflow-hidden bg-maroon text-ivory">
        <Image src={sizedImageSrc(banner, 1600)} alt="" fill priority quality={55} sizes="100vw" unoptimized={isDirectImageSrc(banner)} className="-z-20 object-cover" />
        {video && <BgVideo src={video} className="-z-20" />}
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-maroon-950/95 via-maroon-950/75 to-maroon-950/25" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-maroon-950/70 via-transparent to-transparent" />
        <div className="pointer-events-none absolute inset-5 hidden border border-gold/35 sm:block" />
        <CornerFlourish className="pointer-events-none absolute top-3 left-3 size-12 text-gold/70 sm:top-5 sm:left-5 sm:size-16" />
        <CornerFlourish className="pointer-events-none absolute right-3 bottom-3 size-12 rotate-180 text-gold/70 sm:right-5 sm:bottom-5 sm:size-16" />
        <div className="container-royal flex min-h-[340px] flex-col items-start justify-end py-12 sm:min-h-[440px] sm:py-16">
          <Breadcrumbs items={crumbs} light />
          {eyebrow && <p className="mt-6 font-display text-lg text-gold-200 italic sm:text-xl">{eyebrow}</p>}
          <h1 className="text-gold-metal tracking-royal mt-1 max-w-3xl text-balance break-words font-heading text-2xl leading-tight font-semibold uppercase sm:text-4xl lg:text-5xl">{title}</h1>
          <OrnamentDivider tone="light" className="mt-5 justify-start" />
          {subtitle && <p className="mt-5 max-w-2xl leading-relaxed text-ivory/85">{subtitle}</p>}
          {children}
        </div>
      </header>
    );

  return (
    <header className="bg-jaali border-b border-line bg-ivory-dark">
      <div
        className={cn(
          "container-royal grid items-center gap-8 py-10 sm:py-14",
          image && "lg:grid-cols-[1fr_auto]",
        )}
      >
        <div>
          <Breadcrumbs items={crumbs} />
          {eyebrow && <p className="mt-6 font-display text-lg text-kumkum italic sm:text-xl">{eyebrow}</p>}
          <h1 className="tracking-royal mt-1 text-balance break-words font-heading text-2xl leading-tight font-semibold text-maroon uppercase sm:text-4xl lg:text-5xl">
            {title}
          </h1>
          <OrnamentDivider className="mt-5 justify-start" />
          {subtitle && <p className="mt-5 max-w-2xl leading-relaxed text-ink-soft">{subtitle}</p>}
          {children}
        </div>
        {image && (
          <ArchFrame className="hidden aspect-[4/5] w-48 lg:block">
            <Image src={sizedImageSrc(image, 640)} alt="" fill sizes="192px" unoptimized={isDirectImageSrc(image)} className="object-cover" />
          </ArchFrame>
        )}
      </div>
    </header>
  );
}
