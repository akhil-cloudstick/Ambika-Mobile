// Ported from the approved gold-on-white HTML redesign; the gold ramp mirrors mobile/src/common/theme/colors.ts.
export const colors = {
  brandDeep: "#9a6f0f",
  brand: "#c9971c",
  brandMid: "#d4af37",
  brandLight: "#eccd6f",
  brandPale: "#f7e9c4",
  brandFaint: "#fffbf0",
  brandInk: "#6b4d0a",
  brandRing: "#eadcb6",

  goldStart: "#b8861a",
  goldMid: "#9a6f0f",
  goldEnd: "#7e5a0b",
  nightStart: "#3a3022",
  nightMid: "#2a2418",
  greyStart: "#a3a6ad",
  greyMid: "#888b92",
  greyEnd: "#6b6e76",
  greyShadow: "#3c3e46",

  nav: "#1d1913",
  nav2: "#262118",
  night: "#1d1913",

  accent: "#c9971c",
  accentDeep: "#9a6f0f",
  accentPale: "#f7e9c4",

  ink: "#16171b",
  muted: "#6b6e76",
  placeholder: "#a2a5ad",
  closed: "#9ea1a8",

  // bg/card/line mirror the web frontend's --ivory, --card and --line (frontend/common/styles/app.css).
  bg: "#faf6ec",
  card: "#fffdf7",
  white: "#ffffff",
  shadow: "#000000",
  line: "#e8dcba",
  soft: "#f1f1f3",
  softer: "#f4f4f5",
  track: "#ececee",
  rest: "#e2dccb",
  handle: "#e3e3e6",
  radioBorder: "#c9cbd1",
  switchOff: "#d9dadf",
  backdrop: "rgba(22,23,27,0.42)",

  ivory: "#fbf8f1",
  ivoryLine: "#dcd5c4",
  ivoryBorder: "#e7ddc3",

  onGold: "#ffffff",
  tabActivePill: "rgba(58,40,4,0.32)",

  onSurface: "#ffffff",
  onSurface90: "rgba(255,255,255,0.9)",
  onSurface85: "rgba(255,255,255,0.85)",
  onSurface80: "rgba(255,255,255,0.8)",
  onSurface75: "rgba(255,255,255,0.75)",
  onSurface50: "rgba(255,255,255,0.5)",
  onSurface25: "rgba(255,255,255,0.25)",
  onSurface20: "rgba(255,255,255,0.2)",
  onSurfaceRing: "rgba(255,236,180,0.25)",
  ringCentreGold: "#a97a12",
  ringCentreNight: "#2a2418",
  ringCentreGrey: "#84878e",
  overdueRing: "#ff8a80",
  overdueText: "#ffb4ac",
  overdueChip: "rgba(255,138,128,0.18)",

  green: "#1e7a3a",
  greenBg: "#e8f5ec",
  red: "#c62828",
  redBg: "#fdecec",
  redBorder: "#f3cfcf",
  amber: "#9a5b00",
  amberBg: "#fff3dc",
  blue: "#2f5b8a",
  blueBg: "#e8f0f8",
  info: "#2f5b8a",
  infoBg: "#e8f0f8",

  // splashBase must match the splash backgroundColor in app.json.
  splashBase: "#1D1913",
  splashCentre: "#2E2618",
  splashEdge: "#120F0A",
  splashGlow: "#C9971C",
  splashRingLight: "#F1D488",
  splashRing: "rgba(241,212,136,0.35)",
  splashName: "#E8C766",
  splashSub: "#E9D7A8",
  splashTagline: "rgba(233,215,168,0.62)",
  splashTextGlow: "rgba(201,151,28,0.55)",
} as const;

export const spacing = {
  hairline: 2,
  xxs: 4,
  xs: 6,
  sm: 8,
  smPlus: 10,
  md: 12,
  mdPlus: 14,
  lg: 16,
  lgPlus: 18,
  xl: 20,
  xxl: 24,
  xxxl: 28,
  section: 32,
  block: 48,
  page: 64,
  screenX: 16,
} as const;

export const radius = {
  xs: 4,
  sm: 10,
  md: 12,
  lg: 14,
  xl: 16,
  tile: 20,
  card: 22,
  surface: 26,
  bar: 32,
  pill: 999,
} as const;

export const sizes = {
  touch: 44,
  control: 52,
} as const;

export const fontSize = {
  micro: 8,
  xxs: 10,
  xs: 11,
  sm: 12,
  md: 13,
  base: 14,
  body: 15,
  lg: 16,
  h3: 17,
  xl: 18,
  xxl: 20,
  h2: 22,
  x3: 24,
  x4: 26,
  h1: 28,
  x5: 30,
  display: 34,
  hero: 36,
  jumbo: 38,
} as const;

export const fontWeight = {
  regular: "400",
  medium: "500",
  semibold: "600",
  bold: "700",
  heavy: "800",
} as const;

// Android can't synthesise weights for a custom font, so each Manrope weight is its own loaded face.
export const fonts = {
  body: "Manrope_400Regular",
  bodyMedium: "Manrope_500Medium",
  bodySemiBold: "Manrope_600SemiBold",
  bodyBold: "Manrope_700Bold",
  bodyExtraBold: "Manrope_800ExtraBold",
  display: "Manrope_800ExtraBold",
  serif: "Cinzel_600SemiBold",
  serifBold: "Cinzel_700Bold",
} as const;

export const typeScale = {
  h1: { fontFamily: fonts.display, fontSize: fontSize.h1, letterSpacing: -0.6 },
  h2: { fontFamily: fonts.display, fontSize: fontSize.h2, letterSpacing: -0.4 },
  h3: { fontFamily: fonts.display, fontSize: fontSize.h3 },
  body: { fontFamily: fonts.body, fontSize: fontSize.body },
  label: { fontFamily: fonts.bodySemiBold, fontSize: fontSize.md },
  small: { fontFamily: fonts.bodyMedium, fontSize: fontSize.sm },
} as const;
