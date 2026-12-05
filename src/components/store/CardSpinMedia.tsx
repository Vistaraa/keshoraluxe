"use client";

import { useState } from "react";
import Image from "next/image";
import { Rotate3d, X } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { ArchFrame } from "@/components/royal";
import { Spin360Stage } from "@/components/store/Spin360Stage";
import { isDirectImageSrc, sizedImageSrc } from "@/lib/images";
import { cn } from "@/lib/cn";
import { FOCUS_RING } from "@/lib/design-tokens";
import { NoPhoto } from "./NoPhoto";

export function CardSpinMedia({
  href,
  name,
  image,
  hoverImage,
  images = [],
  spinFrames = [],
  spinVideoUrl,
  model3dUrl,
  metalColour = "YELLOW",
  priority = false,
}: {
  href: string;
  name: string;
  image: string | null;
  hoverImage?: string;
  images?: string[];
  spinFrames?: string[];
  spinVideoUrl?: string;
  model3dUrl?: string;
  metalColour?: string;
  priority?: boolean;
}) {
  const frames = spinFrames.length >= 2 ? spinFrames : images.length >= 2 ? images : [];
  const [spinMode, setSpinMode] = useState(false);

  return (
    <>
      <Link
        href={href}
        aria-label={name}
        onClick={(e) => {
          if (spinMode) e.preventDefault();
        }}
        className={cn("block", FOCUS_RING)}
      >
        <ArchFrame className="aspect-[4/5] w-full transition duration-500 group-hover:-translate-y-0.5">
          {spinMode && (image || frames.length > 0 || spinVideoUrl || model3dUrl) ? (
            <Spin360Stage
              name={name}
              model3dUrl={model3dUrl}
              metalColour={metalColour}
              frames={frames}
              videoUrl={spinVideoUrl}
              fallbackImage={image}
              imageWidth={640}
              sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
              compact
              hint="Drag to explore 360°"
              showSlider={false}
            />
          ) : image ? (
            <>
              <Image
                src={sizedImageSrc(image, 640)}
                alt={name}
                fill
                priority={priority}
                unoptimized={isDirectImageSrc(image)}
                sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
                className="object-cover transition duration-700 group-hover:scale-105"
              />
              <span aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_62%,rgba(44,5,12,.20))]" />
              {hoverImage && (
                <Image
                  src={sizedImageSrc(hoverImage, 640)}
                  alt=""
                  fill
                  unoptimized={isDirectImageSrc(hoverImage)}
                  sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
                  className="object-cover opacity-0 transition duration-700 group-hover:opacity-100"
                />
              )}
            </>
          ) : (
            <NoPhoto />
          )}
        </ArchFrame>
      </Link>

      {(image || model3dUrl) && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setSpinMode((s) => !s);
          }}
          aria-pressed={spinMode}
          aria-label={`Toggle 360° view for ${name}`}
          title="Explore 360° View"
          className={cn(
            "absolute top-[52px] right-2 z-10 inline-flex h-8 items-center gap-1 rounded-full border px-2 font-heading text-[9px] font-semibold tracking-wider uppercase shadow-sm transition",
            spinMode
              ? "border-gold bg-maroon text-gold-100"
              : "border-gold/55 bg-ivory/95 text-maroon hover:border-gold hover:bg-sandal",
            FOCUS_RING,
          )}
        >
          {spinMode ? <X className="size-3" aria-hidden /> : <Rotate3d className="size-3" aria-hidden />}
          <span>360°</span>
        </button>
      )}
    </>
  );
}
