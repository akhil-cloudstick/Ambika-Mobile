import React from "react";
import { Text } from "react-native";

import { colors, typeScale } from "@/common/theme/tokens";
import { textStyle } from "@/common/utils/textStyle";

import type { TextProps } from "react-native";

type Variant = keyof typeof typeScale;

export function ThemedText({ variant = "body", style, color, ...rest }: TextProps & { variant?: Variant; color?: string }) {
  return <Text style={textStyle([typeScale[variant], { color: color ?? colors.ink }, style])} {...rest} />;
}
