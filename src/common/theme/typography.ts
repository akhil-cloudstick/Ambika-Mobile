import { StyleSheet, type StyleProp, type TextStyle } from "react-native";
// Body text is Jost, headings Bodoni Moda — EXACTLY the web app's fonts
// (frontend/app/(product)/layout.tsx + product/styles/app.css: body/.btn in
// Jost, h1–h3/.serif in Bodoni Moda). Loaded via @expo-google-fonts in
// RootLayout.tsx; reference the family names below rather than hardcoding
// font strings in screens. The staff UI kit's Txt picks the Jost face per
// fontWeight via textStyle()/jostFor().
export const fonts = {
  body: "Jost_400Regular",
  bodyMedium: "Jost_500Medium",
  bodySemiBold: "Jost_600SemiBold",
  bodyBold: "Jost_700Bold",
  bodyExtraBold: "Jost_700Bold",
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

// Same as jostFor, under the name the shared UI kit uses.
export function fontFor(weight?: TextStyle["fontWeight"]): string {
  return jostFor(weight as string | number | undefined);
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

// App-wide text size multiplier, applied centrally in Txt (hardcoded
// StyleSheet sizes stay as authored). Rounded to the nearest 0.5.
export const FONT_SCALE = 1.04;
export const scaled = (size: number) => Math.round(size * FONT_SCALE * 2) / 2;

// Resolves a text style: optional size scaling plus the Jost face for the
// weight. An explicit fontFamily is respected untouched.
export function textStyle(style: StyleProp<TextStyle>, scale = true): TextStyle {
  const flat: { -readonly [K in keyof TextStyle]: TextStyle[K] } = { ...(StyleSheet.flatten(style) || {}) };
  if (scale) {
    if (typeof flat.fontSize === "number") flat.fontSize = scaled(flat.fontSize);
    if (typeof flat.lineHeight === "number") flat.lineHeight = scaled(flat.lineHeight);
  }
  if (!flat.fontFamily) {
    flat.fontFamily = jostFor(flat.fontWeight as string | number | undefined);
    flat.fontWeight = "normal";
  }
  return flat;
}
