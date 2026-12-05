import React from "react";
import { View, StyleSheet } from "react-native";

import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import { shadow } from "@/common/theme/shadows";
import { colors, radius, spacing } from "@/common/theme/tokens";

import type { StyleProp, ViewStyle } from "react-native";

export type SurfaceTone = "gold" | "night" | "grey";

const STOPS: Record<SurfaceTone, [string, string, string]> = {
  gold: [colors.goldStart, colors.goldMid, colors.goldEnd],
  night: [colors.nightStart, colors.nightMid, colors.night],
  grey: [colors.greyStart, colors.greyMid, colors.greyEnd],
};

const SHADOWS: Record<SurfaceTone, ViewStyle> = {
  gold: shadow("lg", colors.brandDeep),
  night: shadow("lg", colors.night),
  grey: shadow("lg", colors.greyShadow),
};

type Props = {
  tone?: SurfaceTone;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
};

// Hero card gradient (loan cards, Loan detail header, Profile member card): gold = normal, night = overdue, grey = closed.
export function GoldSurface({ tone = "gold", children, style }: Props) {
  const [a, b, c] = STOPS[tone];
  const id = `surface-${tone}`;

  return (
    <View style={[styles.card, SHADOWS[tone], { backgroundColor: b }, style]}>
      <View style={styles.fill} pointerEvents="none">
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={a} />
              <Stop offset="0.55" stopColor={b} />
              <Stop offset="1" stopColor={c} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
        </Svg>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.surface, padding: spacing.xl },
  fill: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, borderRadius: radius.surface, overflow: "hidden" },
});
