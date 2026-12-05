import React, { useEffect, useState } from "react";
import { Image } from "react-native";

import { useTheme } from "@/common/providers/ThemeProvider";

import type { ImageStyle, StyleProp } from "react-native";

// Bundled staff-app logo, shown until the lender's own logo is known, when none is set, or if it fails to load.
export const DEFAULT_LOGO = require("../../../../assets/ambika.png");

// The logo the super admin set for this lender (see ThemeProvider).
export function BrandLogo({ style }: { style?: StyleProp<ImageStyle> }) {
  const { logoUrl, businessName } = useTheme();
  const [hasFailed, setHasFailed] = useState(false);

  const source = logoUrl && !hasFailed ? { uri: logoUrl } : DEFAULT_LOGO;

  // A replaced logo URL deserves a fresh attempt.
  useEffect(() => setHasFailed(false), [logoUrl]);

  return (
    <Image
      source={source}
      style={style}
      resizeMode="contain"
      accessibilityLabel={businessName}
      onError={() => setHasFailed(true)}
    />
  );
}
