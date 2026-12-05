export interface NavLink {
  label: string;
  href: string;
}

export interface NavData {
  categories: NavLink[];
  collections: NavLink[];
  occasions: NavLink[];
  prices: NavLink[];
  primary: NavLink[];
}

type Translator = (key: string) => string;
type Named = { slug: string; name: string };

/** Builds the menu structure once so the desktop mega menu and mobile drawer stay in sync. */
export function buildNav(categories: Named[], collections: Named[], tNav: Translator): NavData {
  const cat = (slug: string) => categories.find((c) => c.slug === slug);
  const pick = ["necklaces", "earrings", "bangles-kada"]
    .map(cat)
    .filter((c): c is Named => !!c)
    .map((c) => ({ label: c.name, href: `/category/${c.slug}` }));
  return {
    categories: categories.map((c) => ({ label: c.name, href: `/category/${c.slug}` })),
    collections: collections.map((c) => ({ label: c.name, href: `/collections/${c.slug}` })),
    occasions: (["wedding", "engagement", "festive", "daily", "gifting"] as const).map((o) => ({
      label: tNav(`occasion.${o}`),
      href: `/shop?occasion=${o}`,
    })),
    prices: [
      { label: tNav("price.under25"), href: "/shop?max=25000" },
      { label: tNav("price.25to75"), href: "/shop?min=25000&max=75000" },
      { label: tNav("price.75to150"), href: "/shop?min=75000&max=150000" },
      { label: tNav("price.above150"), href: "/shop?min=150000" },
    ],
    primary: [
      { label: tNav("bridal"), href: "/bridal" },
      ...pick.slice(0, 2),
      { label: tNav("customKarigari"), href: "/custom-jewellery" },
      { label: tNav("gifts"), href: "/gifts" },
      { label: tNav("goldRate"), href: "/gold-rate" },
      { label: tNav("appointment"), href: "/appointment" },
    ],
  };
}
