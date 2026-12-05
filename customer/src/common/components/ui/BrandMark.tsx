import React, { useEffect, useState } from "react";
import { Image, StyleSheet, View } from "react-native";

import { useTheme } from "@/common/providers/ThemeProvider";
import { colors, radius } from "@/common/theme/tokens";

import type { StyleProp, ViewStyle } from "react-native";

// The bundled Ambika medallion (same artwork as the splash screen).
const MEDALLION = require("../../../../assets/splash-medallion.png");

type Props = {
  size?: number;
  /** Lighter treatment for the faint background watermark on the sign-in screens. */
  ring?: string;
  style?: StyleProp<ViewStyle>;
};

// Round brand mark: the lender's own logo (see ThemeProvider) when set, else the bundled medallion.
export function BrandMark({ size = 44, ring = colors.brandRing, style }: Props) {
  const { logoUrl, businessName } = useTheme();
  const [hasFailed, setHasFailed] = useState(false);

  const isLenderLogo = !!logoUrl && !hasFailed;

  useEffect(() => setHasFailed(false), [logoUrl]);

  return (
    <View style={[styles.wrap, { width: size, height: size, borderColor: ring }, style]}>
      <Image
        source={isLenderLogo ? { uri: logoUrl as string } : MEDALLION}
        style={isLenderLogo ? { width: size * 0.8, height: size * 0.8 } : { width: size, height: size }}
        resizeMode="contain"
        accessibilityLabel={businessName}
        onError={() => setHasFailed(true)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: colors.card,
    borderRadius: radius.pill,
    borderWidth: 1,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
});
