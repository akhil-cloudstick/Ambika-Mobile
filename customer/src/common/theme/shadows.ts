import { Platform, type ViewStyle } from "react-native";

import { colors } from "@/common/theme/tokens";

export type ShadowLevel = "sm" | "md" | "lg" | "bar";

const IOS: Record<ShadowLevel, { opacity: number; radius: number; offsetY: number; color: string }> = {
  sm: { opacity: 0.08, radius: 4, offsetY: 2, color: colors.shadow },
  md: { opacity: 0.12, radius: 20, offsetY: 12, color: colors.ink },
  lg: { opacity: 0.3, radius: 17, offsetY: 12, color: colors.brandDeep },
  bar: { opacity: 0.35, radius: 15, offsetY: 10, color: colors.brandDeep },
};

const ANDROID_ELEVATION: Record<ShadowLevel, number> = { sm: 2, md: 6, lg: 8, bar: 10 };

export function shadow(level: ShadowLevel, color?: string): ViewStyle {
  const s = IOS[level];
  return Platform.select<ViewStyle>({
    android: { elevation: ANDROID_ELEVATION[level], shadowColor: color ?? s.color },
    default: {
      shadowColor: color ?? s.color,
      shadowOpacity: s.opacity,
      shadowRadius: s.radius,
      shadowOffset: { width: 0, height: s.offsetY },
    },
  });
}
