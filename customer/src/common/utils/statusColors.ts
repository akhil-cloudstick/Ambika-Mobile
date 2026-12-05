import { colors } from "@/common/theme/tokens";

export type StatusTone = "green" | "red" | "amber" | "info" | "brand" | "muted";

// Same tone → chip mapping as the staff app's statusColors.
export function statusColors(tone: StatusTone): { fg: string; bg: string } {
  switch (tone) {
    case "green":
      return { fg: colors.green, bg: colors.greenBg };
    case "red":
      return { fg: colors.red, bg: colors.redBg };
    case "amber":
      return { fg: colors.amber, bg: colors.amberBg };
    case "info":
      return { fg: colors.info, bg: colors.infoBg };
    case "brand":
      return { fg: colors.brandInk, bg: colors.brandPale };
    default:
      return { fg: colors.muted, bg: colors.soft };
  }
}
