import { Cinzel, Cormorant_Garamond, Mulish, Noto_Serif_Gujarati, Tiro_Devanagari_Hindi } from "next/font/google";

const cinzel = Cinzel({ subsets: ["latin"], variable: "--font-cinzel", display: "swap" });
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "600"], // regular (italic eyebrows) and semibold (names, headings)
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});
const mulish = Mulish({ subsets: ["latin"], variable: "--font-mulish", display: "swap" });
// Script fonts load only when Gujarati / Devanagari glyphs appear (unicode-range).
const gujarati = Noto_Serif_Gujarati({
  subsets: ["gujarati"],
  variable: "--font-gujarati",
  display: "swap",
  preload: false,
});
const devanagari = Tiro_Devanagari_Hindi({
  subsets: ["devanagari"],
  weight: "400",
  variable: "--font-devanagari",
  display: "swap",
  preload: false,
});

/** CSS variables for every font; put on <html>. */
export const fontVariables = [cinzel, cormorant, mulish, gujarati, devanagari].map((f) => f.variable).join(" ");
