/**
 * Sample catalogue used for the design preview, and later as the database seed.
 * Replace with the store's real categories, products and rates.
 */
import type { Locale } from "@/i18n/routing";
import { lib } from "./media-library";
import { calculatePrice, type MakingType, type PricingMode, type Purity, type RateTable } from "./pricing";

export type I18nText = { en: string; gu: string; hi: string };

export const t = (text: I18nText, locale: Locale | string) => text[(locale as Locale)] ?? text.en;

/** Sample rates (₹ per gram). The admin will set real rates daily. */
export const SAMPLE_RATES: RateTable = {
  K24: 12850,
  K22: 11780,
  K18: 9640,
  SILVER_925: 165,
};

/**
 * Library photos for the sample products, first = card photo, second = hover/worn.
 * Free-licence stock showing other jewellers' pieces: DEMO ONLY — the Launch checklist
 * flags live products still using them until real photos of your own pieces replace them.
 */
export const PRODUCT_MEDIA: Record<string, string[]> = {
  "KL-BK-003": [lib("bangles-kada", "enamel-kada-pair"), lib("bangles-kada", "enamel-kada-on-velvet"), lib("bangles-kada", "gold-bangles-dark")],
  "KL-NK-001": [lib("bridal-sets", "bridal-set-on-velvet-bust"), lib("bridal-sets", "bridal-set-on-red-saree"), lib("bridal-sets", "bride-maroon-kundan")],
  "KL-ER-014": [lib("earrings", "kundan-jhumka-clay-pot"), lib("earrings", "gold-jhumka-on-ear"), lib("earrings", "gold-jhumka-ruby-white-silk")],
  "KL-SV-004": [lib("earrings", "oxidised-silver-earrings"), lib("earrings", "silver-jhumka-worn"), lib("earrings", "oxidised-jhumki-on-lace")],
  "KL-MT-002": [lib("maang-tikka", "maang-tikka-forehead"), lib("maang-tikka", "maang-tikka-closeup")],
  "KL-MS-011": [lib("mangalsutra", "mangalsutra-in-hand"), lib("mangalsutra", "mangalsutra-pendant-palm")],
  "KL-NT-005": [lib("nath", "bride-pearl-nath"), lib("nath", "bride-with-nath"), lib("nath", "bride-nath-pearl-choker")],
  "KL-PD-009": [lib("necklaces", "gold-pendant-red-stone"), lib("necklaces", "pendant-necklace-on-bust")],
  "KL-NK-021": [lib("necklaces", "kundan-choker-closeup"), lib("necklaces", "kundan-choker-on-bride")],
  "KL-RG-007": [lib("rings", "polki-flower-ring"), lib("rings", "statement-ring-henna-hand"), lib("rings", "polki-ring-pink")],
};

/** Built-in library photos for categories and collections: tile (arch, portrait) + page header (wide). */
export const TAXONOMY_MEDIA: Record<string, { image: string; banner: string }> = {
  "bridal-sets": { image: lib("bridal-sets", "bridal-set-on-velvet-bust"), banner: lib("necklaces", "kundan-choker-on-bride") },
  necklaces: { image: lib("necklaces", "pendant-necklace-on-bust"), banner: lib("necklaces", "kundan-choker-closeup") },
  earrings: { image: lib("earrings", "gold-jhumka-on-ear"), banner: lib("earrings", "kundan-earrings-dark-wood") },
  "bangles-kada": { image: lib("bangles-kada", "bridal-bangles-henna"), banner: lib("bangles-kada", "gold-bangles-textured") },
  rings: { image: lib("rings", "gold-ring-maroon-velvet"), banner: lib("rings", "gold-rings-pedestal") },
  "maang-tikka": { image: lib("maang-tikka", "maang-tikka-closeup"), banner: lib("showroom-and-craft", "kundan-pieces-flat-lay") },
  nath: { image: lib("nath", "bride-with-nath"), banner: lib("necklaces", "bride-layered-necklaces") },
  mangalsutra: { image: lib("mangalsutra", "mangalsutra-in-hand"), banner: lib("showroom-and-craft", "craft-flat-lay-close") },
  "rajwadi-bridal": { image: lib("bridal-sets", "bride-maroon-kundan"), banner: lib("bangles-kada", "bridal-bangles-henna") },
  "kundan-mahal": { image: lib("necklaces", "kundan-set-teal-drops"), banner: lib("necklaces", "kundan-necklace-rose-petals") },
  "polki-heritage": { image: lib("necklaces", "polki-emerald-necklace"), banner: lib("necklaces", "kundan-set-mirror") },
  "temple-gold": { image: lib("temple-gold", "temple-jewellery-red-saree"), banner: lib("necklaces", "temple-pendant-yellow-silk") },
};

/** Home hero slides used until banners are added in the admin (text comes from messages Home.hero.*). */
export const HERO_FALLBACK: { key: string; href: string; image: string; imageMob: string | null; video: string | null }[] = [
  { key: "s1", href: "/collections/rajwadi-bridal", image: "/media/videos/hero-bride-poster.webp", imageMob: null, video: "/media/videos/hero-bride.mp4" },
  { key: "s2", href: "/category/earrings", image: "/media/videos/hero-jhumka-poster.webp", imageMob: null, video: "/media/videos/hero-jhumka.mp4" },
  { key: "s3", href: "/gold-rate", image: "/media/videos/hero-craft-poster.webp", imageMob: null, video: "/media/videos/hero-craft.mp4" },
];

export interface SampleCategory {
  slug: string;
  name: I18nText;
}

export const CATEGORIES: SampleCategory[] = [
  { slug: "bridal-sets", name: { en: "Bridal Sets", gu: "બ્રાઇડલ સેટ", hi: "ब्राइडल सेट" } },
  { slug: "necklaces", name: { en: "Necklaces", gu: "નેકલેસ", hi: "हार" } },
  { slug: "earrings", name: { en: "Earrings & Jhumkas", gu: "ઇયરિંગ્સ અને ઝુમખા", hi: "ईयररिंग्स और झुमके" } },
  { slug: "bangles-kada", name: { en: "Bangles & Kada", gu: "બંગડી અને કડા", hi: "चूड़ियाँ और कड़ा" } },
  { slug: "rings", name: { en: "Rings", gu: "વીંટી", hi: "अंगूठी" } },
  { slug: "maang-tikka", name: { en: "Maang Tikka", gu: "માંગ ટીકા", hi: "मांग टीका" } },
  { slug: "nath", name: { en: "Nath", gu: "નથ", hi: "नथ" } },
  { slug: "mangalsutra", name: { en: "Mangalsutra", gu: "મંગળસૂત્ર", hi: "मंगलसूत्र" } },
];

export interface SampleCollection {
  slug: string;
  name: I18nText;
  blurb: I18nText;
}

export const COLLECTIONS: SampleCollection[] = [
  {
    slug: "rajwadi-bridal",
    name: { en: "Rajwadi Bridal", gu: "રાજવાડી બ્રાઇડલ", hi: "राजवाड़ी ब्राइडल" },
    blurb: { en: "Complete sets for the royal bride", gu: "રાજવી દુલ્હન માટે સંપૂર્ણ સેટ", hi: "शाही दुल्हन के लिए पूरे सेट" },
  },
  {
    slug: "kundan-mahal",
    name: { en: "Kundan Mahal", gu: "કુંદન મહેલ", hi: "कुंदन महल" },
    blurb: { en: "Glass-set brilliance in 22K gold", gu: "22K સોનામાં કુંદનની ચમક", hi: "22K सोने में कुंदन की चमक" },
  },
  {
    slug: "polki-heritage",
    name: { en: "Polki Heritage", gu: "પોલકી હેરિટેજ", hi: "पोल्की हेरिटेज" },
    blurb: { en: "Uncut diamonds, old-world romance", gu: "અનકટ હીરા, જૂના જમાનાની શાન", hi: "अनकट हीरे, पुराने ज़माने की शान" },
  },
  {
    slug: "temple-gold",
    name: { en: "Temple Gold", gu: "ટેમ્પલ ગોલ્ડ", hi: "टेम्पल गोल्ड" },
    blurb: { en: "Divine motifs in antique gold", gu: "એન્ટિક સોનામાં દિવ્ય આકૃતિઓ", hi: "एंटीक सोने में दिव्य आकृतियाँ" },
  },
];

export interface SampleProduct {
  slug: string;
  sku: string;
  name: I18nText;
  category: string;
  collections: string[];
  purity: Purity;
  grossWeight: number;
  netWeight: number;
  pricingMode: PricingMode;
  makingType?: MakingType;
  makingValue?: number;
  stones?: { type: string; price: number }[];
  otherCharges?: number;
  fixedPrice?: number;
  badge?: "new" | "bestseller";
  occasions: string[];
}

export const PRODUCTS: SampleProduct[] = [
  {
    slug: "maharani-kundan-rani-haar",
    sku: "KL-NK-001",
    name: { en: "Maharani Kundan Rani Haar", gu: "મહારાણી કુંદન રાણી હાર", hi: "महारानी कुंदन रानी हार" },
    category: "bridal-sets",
    collections: ["rajwadi-bridal", "kundan-mahal"],
    purity: "K22",
    grossWeight: 86.4,
    netWeight: 72.15,
    pricingMode: "ON_REQUEST",
    badge: "bestseller",
    occasions: ["wedding"],
  },
  {
    slug: "padmavati-temple-jhumka",
    sku: "KL-ER-014",
    name: { en: "Padmavati Temple Jhumka", gu: "પદ્માવતી ટેમ્પલ ઝુમખા", hi: "पद्मावती टेम्पल झुमका" },
    category: "earrings",
    collections: ["temple-gold"],
    purity: "K22",
    grossWeight: 14.2,
    netWeight: 12.8,
    pricingMode: "GOLD_RATE",
    makingType: "PERCENT",
    makingValue: 14,
    stones: [{ type: "RUBY", price: 2400 }, { type: "PEARL", price: 1800 }],
    otherCharges: 45,
    badge: "bestseller",
    occasions: ["wedding", "festive"],
  },
  {
    slug: "shahi-polki-cocktail-ring",
    sku: "KL-RG-007",
    name: { en: "Shahi Polki Cocktail Ring", gu: "શાહી પોલકી કોકટેલ વીંટી", hi: "शाही पोल्की कॉकटेल अंगूठी" },
    category: "rings",
    collections: ["polki-heritage"],
    purity: "K18",
    grossWeight: 7.6,
    netWeight: 6.1,
    pricingMode: "GOLD_RATE",
    makingType: "PER_GRAM",
    makingValue: 1450,
    stones: [{ type: "POLKI", price: 18500 }, { type: "RUBY", price: 3200 }],
    otherCharges: 45,
    badge: "new",
    occasions: ["engagement", "festive"],
  },
  {
    slug: "rajputana-meenakari-kada",
    sku: "KL-BK-003",
    name: { en: "Rajputana Meenakari Kada", gu: "રાજપૂતાના મીનાકારી કડા", hi: "राजपूताना मीनाकारी कड़ा" },
    category: "bangles-kada",
    collections: ["kundan-mahal"],
    purity: "K22",
    grossWeight: 24.5,
    netWeight: 22.3,
    pricingMode: "GOLD_RATE",
    makingType: "PER_GRAM",
    makingValue: 950,
    stones: [{ type: "EMERALD", price: 5600 }],
    otherCharges: 45,
    badge: "new",
    occasions: ["wedding", "festive"],
  },
  {
    slug: "chandrika-kundan-maang-tikka",
    sku: "KL-MT-002",
    name: { en: "Chandrika Kundan Maang Tikka", gu: "ચંદ્રિકા કુંદન માંગ ટીકા", hi: "चंद्रिका कुंदन मांग टीका" },
    category: "maang-tikka",
    collections: ["rajwadi-bridal", "kundan-mahal"],
    purity: "K22",
    grossWeight: 9.8,
    netWeight: 8.2,
    pricingMode: "GOLD_RATE",
    makingType: "PERCENT",
    makingValue: 16,
    stones: [{ type: "KUNDAN", price: 4200 }, { type: "EMERALD", price: 2800 }],
    otherCharges: 45,
    badge: "new",
    occasions: ["wedding"],
  },
  {
    slug: "noor-pearl-nath",
    sku: "KL-NT-005",
    name: { en: "Noor Pearl Nath", gu: "નૂર મોતી નથ", hi: "नूर मोती नथ" },
    category: "nath",
    collections: ["rajwadi-bridal"],
    purity: "K22",
    grossWeight: 4.6,
    netWeight: 3.9,
    pricingMode: "GOLD_RATE",
    makingType: "FIXED",
    makingValue: 4500,
    stones: [{ type: "PEARL", price: 2200 }, { type: "RUBY", price: 900 }],
    otherCharges: 45,
    occasions: ["wedding"],
  },
  {
    slug: "saubhagya-mangalsutra",
    sku: "KL-MS-011",
    name: { en: "Saubhagya Mangalsutra", gu: "સૌભાગ્ય મંગળસૂત્ર", hi: "सौभाग्य मंगलसूत्र" },
    category: "mangalsutra",
    collections: [],
    purity: "K22",
    grossWeight: 11.2,
    netWeight: 10.6,
    pricingMode: "GOLD_RATE",
    makingType: "PER_GRAM",
    makingValue: 780,
    stones: [{ type: "RUBY", price: 1200 }],
    otherCharges: 45,
    badge: "bestseller",
    occasions: ["wedding", "daily"],
  },
  {
    slug: "gulmohar-pendant",
    sku: "KL-PD-009",
    name: { en: "Gulmohar Pendant", gu: "ગુલમહોર પેન્ડન્ટ", hi: "गुलमोहर पेंडेंट" },
    category: "necklaces",
    collections: ["temple-gold"],
    purity: "K18",
    grossWeight: 5.4,
    netWeight: 4.8,
    pricingMode: "GOLD_RATE",
    makingType: "PERCENT",
    makingValue: 12,
    stones: [{ type: "EMERALD", price: 3900 }],
    otherCharges: 45,
    badge: "new",
    occasions: ["daily", "gifting"],
  },
  {
    slug: "hawa-mahal-choker",
    sku: "KL-NK-021",
    name: { en: "Hawa Mahal Choker", gu: "હવા મહેલ ચોકર", hi: "हवा महल चोकर" },
    category: "necklaces",
    collections: ["kundan-mahal"],
    purity: "K22",
    grossWeight: 38.6,
    netWeight: 33.2,
    pricingMode: "GOLD_RATE",
    makingType: "PERCENT",
    makingValue: 15,
    stones: [{ type: "KUNDAN", price: 9800 }, { type: "PEARL", price: 3600 }],
    otherCharges: 45,
    badge: "bestseller",
    occasions: ["wedding", "festive"],
  },
  {
    slug: "meera-silver-jhumki",
    sku: "KL-SV-004",
    name: { en: "Meera Silver Jhumki", gu: "મીરા ચાંદી ઝુમકી", hi: "मीरा चाँदी झुमकी" },
    category: "earrings",
    collections: [],
    purity: "SILVER_925",
    grossWeight: 18.0,
    netWeight: 16.5,
    pricingMode: "FIXED",
    fixedPrice: 6450,
    occasions: ["daily", "gifting"],
  },
];

export function priceFor(p: SampleProduct, rates: RateTable = SAMPLE_RATES) {
  return calculatePrice(
    {
      pricingMode: p.pricingMode,
      purity: p.purity,
      netWeight: p.netWeight,
      makingType: p.makingType,
      makingValue: p.makingValue,
      stones: p.stones,
      otherCharges: p.otherCharges,
      fixedPrice: p.fixedPrice,
    },
    rates,
  );
}

export const TESTIMONIALS = [
  {
    name: "Riddhi & Parth",
    city: "Surat",
    quote: {
      en: "My bridal rani haar was the talk of the wedding. The price breakup made it so easy to trust them.",
      gu: "મારો બ્રાઇડલ રાણી હાર આખા લગ્નમાં ચર્ચામાં રહ્યો. કિંમતની વિગતથી વિશ્વાસ કરવો સહેલો બન્યો.",
      hi: "मेरा ब्राइडल रानी हार पूरी शादी में चर्चा में रहा। कीमत के विवरण से भरोसा करना आसान हो गया।",
    },
  },
  {
    name: "Hetal Mehta",
    city: "Ahmedabad",
    quote: {
      en: "The jhumkas look even better in person. Beautiful packaging and delivered fully insured.",
      gu: "ઝુમખા રૂબરૂમાં વધુ સુંદર લાગે છે. સરસ પેકેજિંગ અને સંપૂર્ણ વીમા સાથે ડિલિવરી.",
      hi: "झुमके सामने से और भी सुंदर लगते हैं। सुंदर पैकेजिंग और पूरी बीमित डिलीवरी।",
    },
  },
  {
    name: "Ananya Rathore",
    city: "Jaipur",
    quote: {
      en: "Felt like shopping in a palace. The video call with their stylist helped me choose the perfect set.",
      gu: "મહેલમાં ખરીદી કરતા હોય એવું લાગ્યું. સ્ટાઇલિસ્ટ સાથેના વિડિયો કૉલથી પરફેક્ટ સેટ પસંદ કર્યો.",
      hi: "लगा जैसे महल में खरीदारी कर रही हूँ। स्टाइलिस्ट के साथ वीडियो कॉल से सही सेट चुन पाई।",
    },
  },
];
