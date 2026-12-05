import { cache } from "react";
import { z } from "zod";
import { db } from "./db";
import { STATE_NAMES } from "./shop/states";
import { storeCache } from "./store-cache";

/** Store details edited in Admin → Settings. Empty strings mean "not set yet". */
export const storeSchema = z.object({
  legalName: z.string().max(120).default(""),
  phone: z.string().max(30).default(""),
  whatsapp: z
    .string()
    .max(15)
    .regex(/^\d*$/, "WhatsApp number: digits only, with country code (e.g. 919876543210)")
    .default(""),
  email: z.union([z.literal(""), z.email()]).default(""),
  address: z.string().max(300).default(""),
  /** The store's state — decides CGST+SGST vs IGST on invoices. */
  state: z.union([z.literal(""), z.string().refine((v) => STATE_NAMES.includes(v), "Choose a state from the list")]).default(""),
  mapUrl: z.union([z.literal(""), z.url()]).default(""),
  hours: z.string().max(120).default(""),
  gstin: z
    .string()
    .max(15)
    .regex(/^$|^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/, "GSTIN must be 15 characters, e.g. 24ABCDE1234F1Z5")
    .default(""),
  bisLicence: z.string().max(40).default(""),
  instagram: z.union([z.literal(""), z.url()]).default(""),
  facebook: z.union([z.literal(""), z.url()]).default(""),
  youtube: z.union([z.literal(""), z.url()]).default(""),
  /** Where parcels are picked up from — used for delivery estimates. */
  pickupPincode: z.string().regex(/^$|^[1-9]\d{5}$/, "PIN code must be 6 digits").default(""),
  /** Days after delivery a customer may request a return (0 = no online returns). */
  returnDays: z.coerce.number().int().min(0).max(60).default(7),
  /** Appointment times offered, e.g. "11:00,12:30,14:00". */
  appointmentSlots: z
    .string()
    .regex(/^$|^([01]\d|2[0-3]):[0-5]\d(,\s*([01]\d|2[0-3]):[0-5]\d)*$/, "Times like 11:00, 14:30 separated by commas")
    .default("11:00,12:30,14:00,15:30,17:00,18:30"),
  /** Weekdays the store is closed for appointments: 0 = Sunday … 6 = Saturday. */
  closedWeekdays: z.string().regex(/^$|^[0-6](,[0-6])*$/, "Use numbers 0–6 separated by commas (0 = Sunday)").default("0"),
  /** Staff alerts for new orders, enquiries and appointments. Empty = use the store email / WhatsApp. */
  alertEmail: z.union([z.literal(""), z.email()]).default(""),
  alertWhatsapp: z.string().max(15).regex(/^\d*$/, "Digits only, with country code").default(""),
  codEnabled: z.boolean().default(true),
  /** Cash on delivery is offered only up to this order total (₹). */
  codLimit: z.coerce.number().min(0).max(10_000_000).default(50000),
  /** Collection URL slug powering the /bridal page (e.g. "rajwadi-bridal"). */
  bridalCollectionSlug: z.string().trim().max(80).regex(/^$|^[a-z0-9-]+$/, "Use lowercase letters, numbers and hyphens").default("rajwadi-bridal"),
});

export type StoreSettings = z.infer<typeof storeSchema>;

const loadStoreSettings = storeCache(["store-settings"], async (): Promise<StoreSettings> => {
  const row = await db.setting.findUnique({ where: { key: "store" } });
  const parsed = storeSchema.safeParse(row?.value ?? {});
  return parsed.success ? parsed.data : storeSchema.parse({});
});

export const getStoreSettings = cache(async (): Promise<StoreSettings> => loadStoreSettings());
