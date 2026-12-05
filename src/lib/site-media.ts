import { cache } from "react";
import { z } from "zod";
import { db } from "./db";
import { OPTIONAL_IMAGE_URL_RE, OPTIONAL_VIDEO_URL_RE } from "./images";
import { lib } from "./media-library";
import { storeCache } from "./store-cache";

/** Photos and videos on fixed pages, edited in Admin → Site photos & video. */
export const SITE_MEDIA_DEFAULTS = {
  homeBridalImage: "/media/videos/bridal-hands-poster.webp",
  homeBridalVideo: "/media/videos/bridal-hands.mp4",
  aboutBanner: lib("showroom-and-craft", "gold-flat-lay"),
  aboutStory: lib("showroom-and-craft", "necklace-on-black-bust"),
  appointmentImage: lib("showroom-and-craft", "showroom-display"),
  appointmentBanner: lib("showroom-and-craft", "kundan-pieces-flat-lay"),
  bridalBanner: lib("bridal-sets", "bride-maroon-kundan"),
  bridalVideo: "/media/videos/hero-bride.mp4",
  shopBanner: lib("showroom-and-craft", "gold-flat-lay"),
  goldRateBanner: "/media/videos/hero-craft-poster.webp",
  goldRateVideo: "/media/videos/hero-craft.mp4",
  collectionsBanner: "",
  journalBanner: "",
  contactBanner: "",
  trackBanner: "",
};

export type SiteMedia = typeof SITE_MEDIA_DEFAULTS;
export type SiteMediaKey = keyof SiteMedia;

const img = z.string().regex(OPTIONAL_IMAGE_URL_RE, "Choose a photo from the library or upload one");
const vid = z.string().regex(OPTIONAL_VIDEO_URL_RE, "Choose a video from the library or paste a Cloudinary video link");

export const siteMediaSchema = z.object({
  homeBridalImage: img,
  homeBridalVideo: vid,
  aboutBanner: img,
  aboutStory: img,
  appointmentImage: img,
  appointmentBanner: img,
  bridalBanner: img,
  bridalVideo: vid,
  shopBanner: img,
  goldRateBanner: img,
  goldRateVideo: vid,
  collectionsBanner: img,
  journalBanner: img,
  contactBanner: img,
  trackBanner: img,
});

/** Admin labels, in display order. */
export const SITE_MEDIA_FIELDS: { key: SiteMediaKey; label: string; hint: string; kind: "image" | "video" }[] = [
  { key: "homeBridalImage", label: "Home · Bridal story photo", hint: "Arch on the maroon bridal section. Also the video's still frame.", kind: "image" },
  { key: "homeBridalVideo", label: "Home · Bridal story video", hint: "Plays silently inside the arch. Leave empty for the photo only.", kind: "video" },
  { key: "bridalBanner", label: "Bridal page · Header photo", hint: "Wide photo behind the Bridal page title.", kind: "image" },
  { key: "bridalVideo", label: "Bridal page · Header video", hint: "Plays behind the title instead of the photo.", kind: "video" },
  { key: "shopBanner", label: "Shop All · Header photo", hint: "Wide banner behind All Jewellery Shop heading.", kind: "image" },
  { key: "goldRateBanner", label: "Gold Rate · Header photo", hint: "Poster/fallback photo behind Today's Gold Rate header.", kind: "image" },
  { key: "goldRateVideo", label: "Gold Rate · Header video", hint: "Plays silently behind Today's Gold Rate header.", kind: "video" },
  { key: "appointmentBanner", label: "Book appointment · Header photo", hint: "Wide header background on Book Showroom Visit page.", kind: "image" },
  { key: "appointmentImage", label: "Book appointment · Side arch photo", hint: "Arch beside the booking form.", kind: "image" },
  { key: "aboutBanner", label: "About · Header photo", hint: "Wide photo behind the About title.", kind: "image" },
  { key: "aboutStory", label: "About · Story photo", hint: "Arch beside the heritage story.", kind: "image" },
  { key: "collectionsBanner", label: "Collections · Header photo", hint: "Optional header banner on the Collections gallery.", kind: "image" },
  { key: "journalBanner", label: "Journal · Header photo", hint: "Optional header banner on the Royal Journal page.", kind: "image" },
  { key: "contactBanner", label: "Contact · Header photo", hint: "Optional header banner on the Contact Us page.", kind: "image" },
  { key: "trackBanner", label: "Track Order · Header photo", hint: "Optional header banner on the Order Tracking page.", kind: "image" },
];

const loadSiteMedia = storeCache(["site-media"], async (): Promise<SiteMedia> => {
  const row = await db.setting.findUnique({ where: { key: "media" } });
  const parsed = siteMediaSchema.partial().safeParse(row?.value ?? {});
  return { ...SITE_MEDIA_DEFAULTS, ...(parsed.success ? parsed.data : {}) };
});

/** Saved values over the defaults; an empty saved value means "none". */
export const getSiteMedia = cache(async (): Promise<SiteMedia> => loadSiteMedia());
