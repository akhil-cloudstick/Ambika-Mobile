import { StyleSheet, Text, type TextProps } from "react-native";
import { jostFor } from "@/common/theme/typography";
import { styles } from "./base";

// Staff UI text: Jost, the web app's body face. The face is picked from the
// style's fontWeight (Android needs one font file per weight — see jostFor),
// and an explicit fontFamily in the style still wins. Base size is the
// prototype's .app 14.5.
export function Txt({ style, ...rest }: TextProps) {
  const flat = StyleSheet.flatten(style) || {};
  const family = flat.fontFamily ?? jostFor(flat.fontWeight);
  return <Text allowFontScaling={false} {...rest} style={[styles.txt, style, { fontFamily: family }]} />;
}
