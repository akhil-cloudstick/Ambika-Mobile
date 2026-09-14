// Ported from frontend/app/app/app.css ":root" — the Ambika Gold Finance
// admin theme. Keep these values in sync with that file; do not invent new
// colors in screens/components, import from here instead.
//
// The key names below are the ROLE each colour plays, not its hue, so a
// re-theme stays a values-only change: `brand` is the primary (buttons,
// links, active state); `nav`/`nav2` are the dark grounds; `accent` is
// rationed deliberately.
//
// The brand ramp mirrors the web app's six derived steps for seed #c9971c.
// `brand` is darker than that raw gold on purpose — it is text and button
// fill and must clear 4.5:1; the undarkened gold lives on brandMid/
// brandLight, which are fills rather than text. Unlike the web app this
// file is static: the mobile client has no per-tenant branding fetch.
export const colors = {
  brandDeep: "#5d4300",
  brand: "#846100",
  brandMid: "#9c7300",
  brandLight: "#c8aa6e",
  brandPale: "#f6efe4",
  brandFaint: "#fcf9f4",

  nav: "#2b1a5e",
  nav2: "#45248f",

  accent: "#ef7f28",
  accentDeep: "#a85205",
  accentPale: "#fdeeda",

  ink: "#16233d",
  muted: "#64748b",

  bg: "#f7f6fb",
  card: "#ffffff",
  line: "#e9e4f2",

  green: "#157f4a",
  greenBg: "#e6f5ed",
  red: "#c0392b",
  redBg: "#fcebe9",
  amber: "#b57a0a",
  amberBg: "#fdf3dc",
  // Teal rather than blue, so an "informational" tone cannot be mistaken for
  // a brand tone at a glance.
  info: "#0e7490",
  infoBg: "#e0f2f7",
} as const;

// "brand"/"info" replace the old "gold"/"blue" tones — they name the role, so
// they survive a re-theme. Matches the .chip.* classes in the web app and the
// STATUS_COLOR map in frontend/common/utils/format.ts; keep all three in step.
export type StatusTone = "green" | "red" | "amber" | "info" | "brand" | "muted";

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
      return { fg: colors.brand, bg: colors.brandPale };
    default:
      return { fg: colors.muted, bg: colors.brandFaint };
  }
}
