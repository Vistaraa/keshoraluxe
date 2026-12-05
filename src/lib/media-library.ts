/**
 * Built-in photo & video library (public/media). Free-licence stock from Pexels
 * (https://www.pexels.com/license/ — commercial use, no credit required); 4K originals
 * are in media-library/. Generated list — add new entries when adding files.
 */

export const MEDIA_GROUPS: Record<string, string> = {
  "bridal-sets": "Bridal sets",
  "necklaces": "Necklaces",
  "earrings": "Earrings",
  "bangles-kada": "Bangles & kada",
  "rings": "Rings",
  "maang-tikka": "Maang tikka",
  "nath": "Nath",
  "mangalsutra": "Mangalsutra",
  "temple-gold": "Temple gold",
  "showroom-and-craft": "Showroom & craft"
};

export interface LibraryImage {
  src: string;
  group: string;
  label: string;
  width: number;
  height: number;
  pexelsId: string;
}

export const MEDIA_LIBRARY: LibraryImage[] = [
  { src: "/media/library/bridal-sets/bridal-set-on-red-saree.webp", group: "bridal-sets", label: "Bridal set on red saree", width: 1807, height: 2400, pexelsId: "35059564" },
  { src: "/media/library/bridal-sets/bridal-set-on-velvet-bust.webp", group: "bridal-sets", label: "Bridal set on velvet bust", width: 1920, height: 2400, pexelsId: "28347073" },
  { src: "/media/library/bridal-sets/bridal-set-thali-display.webp", group: "bridal-sets", label: "Bridal set thali display", width: 1600, height: 2400, pexelsId: "29038003" },
  { src: "/media/library/bridal-sets/bride-golden-dupatta.webp", group: "bridal-sets", label: "Bride golden dupatta", width: 1600, height: 2400, pexelsId: "30780337" },
  { src: "/media/library/bridal-sets/bride-ivory-lehenga.webp", group: "bridal-sets", label: "Bride ivory lehenga", width: 1600, height: 2400, pexelsId: "9419311" },
  { src: "/media/library/bridal-sets/bride-maroon-kundan.webp", group: "bridal-sets", label: "Bride maroon kundan", width: 1600, height: 2133, pexelsId: "31731761" },
  { src: "/media/library/bridal-sets/bride-pastel-nath.webp", group: "bridal-sets", label: "Bride pastel nath", width: 1600, height: 2400, pexelsId: "5814060" },
  { src: "/media/library/necklaces/antique-necklace-red-silk.webp", group: "necklaces", label: "Antique necklace red silk", width: 1600, height: 2400, pexelsId: "39797489" },
  { src: "/media/library/necklaces/bride-layered-necklaces.webp", group: "necklaces", label: "Bride layered necklaces", width: 2400, height: 1600, pexelsId: "34479808" },
  { src: "/media/library/necklaces/gold-pendant-red-stone.webp", group: "necklaces", label: "Gold pendant red stone", width: 1500, height: 2400, pexelsId: "32780784" },
  { src: "/media/library/necklaces/kundan-choker-closeup.webp", group: "necklaces", label: "Kundan choker closeup", width: 2400, height: 1496, pexelsId: "31772511" },
  { src: "/media/library/necklaces/kundan-choker-on-bride.webp", group: "necklaces", label: "Kundan choker on bride", width: 2400, height: 1600, pexelsId: "5043048" },
  { src: "/media/library/necklaces/kundan-necklace-rose-petals.webp", group: "necklaces", label: "Kundan necklace rose petals", width: 2400, height: 1600, pexelsId: "36650259" },
  { src: "/media/library/necklaces/kundan-set-mirror.webp", group: "necklaces", label: "Kundan set mirror", width: 2400, height: 1601, pexelsId: "13595802" },
  { src: "/media/library/necklaces/kundan-set-teal-drops.webp", group: "necklaces", label: "Kundan set teal drops", width: 1801, height: 2400, pexelsId: "33154729" },
  { src: "/media/library/necklaces/pendant-necklace-on-bust.webp", group: "necklaces", label: "Pendant necklace on bust", width: 1600, height: 2133, pexelsId: "20768279" },
  { src: "/media/library/necklaces/polki-emerald-necklace.webp", group: "necklaces", label: "Polki emerald necklace", width: 2400, height: 1714, pexelsId: "13595451" },
  { src: "/media/library/necklaces/temple-pendant-yellow-silk.webp", group: "necklaces", label: "Temple pendant yellow silk", width: 2400, height: 1596, pexelsId: "5820156" },
  { src: "/media/library/earrings/chandbali-earrings-stand.webp", group: "earrings", label: "Chandbali earrings stand", width: 1600, height: 2400, pexelsId: "32989030" },
  { src: "/media/library/earrings/chandelier-earring-bride.webp", group: "earrings", label: "Chandelier earring bride", width: 1600, height: 2400, pexelsId: "2733490" },
  { src: "/media/library/earrings/gold-jhumka-on-ear.webp", group: "earrings", label: "Gold jhumka on ear", width: 1600, height: 2133, pexelsId: "37601639" },
  { src: "/media/library/earrings/gold-jhumka-ruby-white-silk.webp", group: "earrings", label: "Gold jhumka ruby white silk", width: 2400, height: 1627, pexelsId: "29415954" },
  { src: "/media/library/earrings/jhumka-with-gajra.webp", group: "earrings", label: "Jhumka with gajra", width: 1600, height: 2400, pexelsId: "14825057" },
  { src: "/media/library/earrings/kundan-earrings-dark-wood.webp", group: "earrings", label: "Kundan earrings dark wood", width: 2400, height: 1714, pexelsId: "13595789" },
  { src: "/media/library/earrings/kundan-jhumka-clay-pot.webp", group: "earrings", label: "Kundan jhumka clay pot", width: 2000, height: 1500, pexelsId: "13595577" },
  { src: "/media/library/earrings/oxidised-jhumki-on-lace.webp", group: "earrings", label: "Oxidised jhumki on lace", width: 1602, height: 2400, pexelsId: "17528105" },
  { src: "/media/library/earrings/oxidised-silver-earrings.webp", group: "earrings", label: "Oxidised silver earrings", width: 2400, height: 2292, pexelsId: "20850030" },
  { src: "/media/library/earrings/silver-jhumka-worn.webp", group: "earrings", label: "Silver jhumka worn", width: 1920, height: 2400, pexelsId: "35558008" },
  { src: "/media/library/earrings/wearing-jhumka.webp", group: "earrings", label: "Wearing jhumka", width: 1600, height: 2400, pexelsId: "8489654" },
  { src: "/media/library/bangles-kada/bangles-and-mehndi.webp", group: "bangles-kada", label: "Bangles and mehndi", width: 2400, height: 1600, pexelsId: "1444441" },
  { src: "/media/library/bangles-kada/bangles-with-flowers.webp", group: "bangles-kada", label: "Bangles with flowers", width: 2400, height: 1600, pexelsId: "20521805" },
  { src: "/media/library/bangles-kada/bridal-bangles-henna.webp", group: "bangles-kada", label: "Bridal bangles henna", width: 1600, height: 2133, pexelsId: "27024458" },
  { src: "/media/library/bangles-kada/enamel-kada-on-velvet.webp", group: "bangles-kada", label: "Enamel kada on velvet", width: 1600, height: 2400, pexelsId: "32988535" },
  { src: "/media/library/bangles-kada/enamel-kada-pair.webp", group: "bangles-kada", label: "Enamel kada pair", width: 2400, height: 1600, pexelsId: "32988531" },
  { src: "/media/library/bangles-kada/gold-bangles-dark.webp", group: "bangles-kada", label: "Gold bangles dark", width: 2400, height: 1600, pexelsId: "20493839" },
  { src: "/media/library/bangles-kada/gold-bangles-textured.webp", group: "bangles-kada", label: "Gold bangles textured", width: 2400, height: 1603, pexelsId: "37485307" },
  { src: "/media/library/bangles-kada/kada-and-mehndi.webp", group: "bangles-kada", label: "Kada and mehndi", width: 2400, height: 1597, pexelsId: "20626511" },
  { src: "/media/library/bangles-kada/kada-on-mehndi-hands.webp", group: "bangles-kada", label: "Kada on mehndi hands", width: 2400, height: 1600, pexelsId: "29169307" },
  { src: "/media/library/rings/gold-bands-outdoors.webp", group: "rings", label: "Gold bands outdoors", width: 2400, height: 1601, pexelsId: "1670723" },
  { src: "/media/library/rings/gold-ring-maroon-velvet.webp", group: "rings", label: "Gold ring maroon velvet", width: 1920, height: 2400, pexelsId: "30162861" },
  { src: "/media/library/rings/gold-ring-on-hand.webp", group: "rings", label: "Gold ring on hand", width: 1600, height: 2400, pexelsId: "16689780" },
  { src: "/media/library/rings/gold-rings-pedestal.webp", group: "rings", label: "Gold rings pedestal", width: 2400, height: 1600, pexelsId: "12320902" },
  { src: "/media/library/rings/polki-flower-ring.webp", group: "rings", label: "Polki flower ring", width: 2400, height: 1714, pexelsId: "13595819" },
  { src: "/media/library/rings/polki-ring-pink.webp", group: "rings", label: "Polki ring pink", width: 2400, height: 1714, pexelsId: "13595442" },
  { src: "/media/library/rings/rings-on-glass.webp", group: "rings", label: "Rings on glass", width: 1600, height: 2400, pexelsId: "13524236" },
  { src: "/media/library/rings/statement-ring-henna-hand.webp", group: "rings", label: "Statement ring henna hand", width: 2400, height: 1600, pexelsId: "1430956" },
  { src: "/media/library/maang-tikka/bride-tikka-and-nath.webp", group: "maang-tikka", label: "Bride tikka and nath", width: 1600, height: 2400, pexelsId: "6570017" },
  { src: "/media/library/maang-tikka/bride-tikka-veil.webp", group: "maang-tikka", label: "Bride tikka veil", width: 1597, height: 2400, pexelsId: "10429558" },
  { src: "/media/library/maang-tikka/maang-tikka-closeup.webp", group: "maang-tikka", label: "Maang tikka closeup", width: 1600, height: 2400, pexelsId: "11742214" },
  { src: "/media/library/maang-tikka/maang-tikka-forehead.webp", group: "maang-tikka", label: "Maang tikka forehead", width: 1599, height: 2400, pexelsId: "38781247" },
  { src: "/media/library/maang-tikka/matha-patti-bride.webp", group: "maang-tikka", label: "Matha patti bride", width: 1350, height: 2400, pexelsId: "9157350" },
  { src: "/media/library/maang-tikka/tikka-side-portrait.webp", group: "maang-tikka", label: "Tikka side portrait", width: 1600, height: 2400, pexelsId: "8881950" },
  { src: "/media/library/nath/bride-nath-maroon.webp", group: "nath", label: "Bride nath maroon", width: 1660, height: 2400, pexelsId: "13966967" },
  { src: "/media/library/nath/bride-nath-pearl-choker.webp", group: "nath", label: "Bride nath pearl choker", width: 2400, height: 1600, pexelsId: "38391096" },
  { src: "/media/library/nath/bride-pearl-nath.webp", group: "nath", label: "Bride pearl nath", width: 1600, height: 2400, pexelsId: "28953743" },
  { src: "/media/library/nath/bride-with-nath.webp", group: "nath", label: "Bride with nath", width: 1597, height: 2400, pexelsId: "33078544" },
  { src: "/media/library/nath/nath-turquoise-dupatta.webp", group: "nath", label: "Nath turquoise dupatta", width: 1350, height: 2400, pexelsId: "8908596" },
  { src: "/media/library/nath/smiling-bride-nath.webp", group: "nath", label: "Smiling bride nath", width: 1600, height: 2400, pexelsId: "19236578" },
  { src: "/media/library/mangalsutra/mangalsutra-ceremony.webp", group: "mangalsutra", label: "Mangalsutra ceremony", width: 1600, height: 2400, pexelsId: "38780797" },
  { src: "/media/library/mangalsutra/mangalsutra-in-hand.webp", group: "mangalsutra", label: "Mangalsutra in hand", width: 1600, height: 2400, pexelsId: "7862219" },
  { src: "/media/library/mangalsutra/mangalsutra-pendant-palm.webp", group: "mangalsutra", label: "Mangalsutra pendant palm", width: 1597, height: 2400, pexelsId: "12717894" },
  { src: "/media/library/temple-gold/temple-jewellery-ivory-saree.webp", group: "temple-gold", label: "Temple jewellery ivory saree", width: 1600, height: 2400, pexelsId: "39280293" },
  { src: "/media/library/temple-gold/temple-jewellery-red-saree.webp", group: "temple-gold", label: "Temple jewellery red saree", width: 1600, height: 2400, pexelsId: "37597740" },
  { src: "/media/library/temple-gold/temple-jewellery-silk.webp", group: "temple-gold", label: "Temple jewellery silk", width: 1600, height: 2400, pexelsId: "38773208" },
  { src: "/media/library/showroom-and-craft/craft-flat-lay-close.webp", group: "showroom-and-craft", label: "Craft flat lay close", width: 2400, height: 1603, pexelsId: "37485313" },
  { src: "/media/library/showroom-and-craft/gold-flat-lay.webp", group: "showroom-and-craft", label: "Gold flat lay", width: 2400, height: 1600, pexelsId: "37485302" },
  { src: "/media/library/showroom-and-craft/kundan-pieces-flat-lay.webp", group: "showroom-and-craft", label: "Kundan pieces flat lay", width: 2400, height: 1603, pexelsId: "37485315" },
  { src: "/media/library/showroom-and-craft/model-kundan-portrait.webp", group: "showroom-and-craft", label: "Model kundan portrait", width: 1600, height: 2400, pexelsId: "30452287" },
  { src: "/media/library/showroom-and-craft/necklace-on-black-bust.webp", group: "showroom-and-craft", label: "Necklace on black bust", width: 1919, height: 2400, pexelsId: "28976815" },
  { src: "/media/library/showroom-and-craft/showroom-bust-chains.webp", group: "showroom-and-craft", label: "Showroom bust chains", width: 1919, height: 2400, pexelsId: "29013500" },
  { src: "/media/library/showroom-and-craft/showroom-display.webp", group: "showroom-and-craft", label: "Showroom display", width: 1806, height: 2400, pexelsId: "29043373" },
];

export interface LibraryVideo {
  src: string;
  /** Lighter version for phones. */
  srcMobile?: string;
  poster: string;
  label: string;
  pexelsId: string;
}

export const MEDIA_VIDEOS: LibraryVideo[] = [
  { src: "/media/videos/hero-bride.mp4", srcMobile: "/media/videos/hero-bride-mobile.mp4", poster: "/media/videos/hero-bride-poster.webp", label: "Indian bride in Polki kundan choker & maang tikka", pexelsId: "27239912" },
  { src: "/media/videos/hero-jhumka.mp4", srcMobile: "/media/videos/hero-jhumka-mobile.mp4", poster: "/media/videos/hero-jhumka-poster.webp", label: "Ruby, emerald & pearl temple-bell jhumkas in candlelight", pexelsId: "10835737" },
  { src: "/media/videos/hero-craft.mp4", srcMobile: "/media/videos/hero-craft-mobile.mp4", poster: "/media/videos/hero-craft-poster.webp", label: "22K gold filigree dome ring & coral craft table", pexelsId: "5705007" },
  { src: "/media/videos/bridal-hands.mp4", poster: "/media/videos/bridal-hands-poster.webp", label: "Bridal hands with bangles", pexelsId: "11122341" },
];

export const videoBySrc = (src: string | null | undefined) => (src ? MEDIA_VIDEOS.find((v) => v.src === src) : undefined);

/** Library path by group + file name, e.g. lib("necklaces", "polki-emerald-necklace"). */
export const lib = (group: string, name: string) => `/media/library/${group}/${name}.webp`;
