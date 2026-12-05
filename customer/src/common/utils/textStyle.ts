import { StyleSheet, type StyleProp, type TextStyle } from "react-native";

import { fonts } from "@/common/theme/tokens";

export function bodyFontFor(weight?: string | number): string {
  const w = Number(weight === "bold" ? 700 : weight === "normal" || weight == null ? 400 : weight);
  if (w >= 800) return fonts.bodyExtraBold;
  if (w >= 700) return fonts.bodyBold;
  if (w >= 600) return fonts.bodySemiBold;
  if (w >= 500) return fonts.bodyMedium;
  return fonts.body;
}

// Swaps fontWeight for the matching Manrope face so bold renders on Android; other families are left alone.
export function textStyle(style: StyleProp<TextStyle>): TextStyle {
  const flat: { -readonly [K in keyof TextStyle]: TextStyle[K] } = { ...(StyleSheet.flatten(style) || {}) };
  if (!flat.fontFamily || flat.fontFamily.startsWith("Manrope_")) {
    if (flat.fontWeight != null && flat.fontWeight !== "normal") {
      flat.fontFamily = bodyFontFor(flat.fontWeight as string | number);
      flat.fontWeight = "normal";
    } else if (!flat.fontFamily) {
      flat.fontFamily = fonts.body;
    }
  }
  return flat;
}
