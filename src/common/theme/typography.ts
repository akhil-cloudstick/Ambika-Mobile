import { Platform } from "react-native";
// Body text is Jost, headings Bodoni Moda — EXACTLY the web app's fonts
// (frontend/app/(product)/layout.tsx + product/styles/app.css: body/.btn in
// Jost, h1–h3/.serif in Bodoni Moda). Loaded via @expo-google-fonts in
// app/_layout.tsx; reference the family names below rather than hardcoding
// font strings in screens. The staff UI kit's Txt (components/ui/base.tsx)
// picks the Jost face per fontWeight via jostFor().
export const fonts = {
  body: "Jost_400Regular",
  bodyMedium: "Jost_500Medium",
  bodySemiBold: "Jost_600SemiBold",
  bodyBold: "Jost_700Bold",
  display: "BodoniModa_700Bold",
  serif: "BodoniModa_700Bold",
};

/* Android cannot synthesise weights for a custom font: each weight is its own
 * font file and must be named explicitly. Maps a fontWeight to the matching
 * loaded Jost face. */
export function jostFor(weight?: string | number): string {
  const w = Number(weight === "bold" ? 700 : weight === "normal" || weight == null ? 400 : weight);
  if (w >= 700) return fonts.bodyBold;
  if (w >= 600) return fonts.bodySemiBold;
  if (w >= 500) return fonts.bodyMedium;
  return fonts.body;
}

export const typeScale = {
  // Headings in Bodoni Moda, like the web's h1–h3.
  h1: { fontFamily: fonts.display, fontSize: 32, fontWeight: "700" as const },
  h2: { fontFamily: fonts.display, fontSize: 26, fontWeight: "700" as const },
  h3: { fontFamily: fonts.display, fontSize: 21, fontWeight: "700" as const },
  body: { fontFamily: fonts.body, fontSize: 15 },
  label: { fontFamily: fonts.bodyMedium, fontSize: 13 },
  small: { fontFamily: fonts.body, fontSize: 12 },
} as const;
