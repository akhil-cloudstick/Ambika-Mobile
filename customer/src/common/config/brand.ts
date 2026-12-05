// Single source of every brand string; mirrors frontend/common/config/brand.ts so printed slips match on web and mobile.
export const BRAND = {
  /** Display name for chrome and drawer footers. */
  name: "Ambika Gold Finance",
  /** Compact form for tight spots — tab titles, headers, splash. */
  shortName: "Ambika",
  /** Full legal name — print headers, copyright, payment sheets. */
  legalName: "Ambika Gold Finance",
  descriptor: "Gold Loans & Finance",
  // Gujarat money-lender registration: the same values as the Ambika app and the web BRAND.
  kmlReg: "GMLVAL2627000029",
  kmlRegLabel: "Reg. No: GMLVAL2627000029",
  phones: ["+91 9000012345", "+91 9000067890"],
} as const;

/** `+91 9000012345 | +91 9000067890` — the wordmark's own separator style. */
export const BRAND_PHONES = BRAND.phones.join("  |  ");

// expo-print HTML has no theme object, so literal hex; keep in sync with theme/tokens.ts and the web PRINT_COLORS.
export const PRINT_COLORS = {
  brand: "#c9971c", // --gold
  brandDeep: "#9a6f0f", // --gold-deep
  accent: "#d4af37", // --gold-mid
  ink: "#3a3325", // --ink
  muted: "#8a7d5a", // --muted
  line: "#e8dcba", // --line
  tint: "#faf6ec", // --ivory
} as const;
