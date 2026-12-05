import { deriveBrandRampHex, DEFAULT_BRAND_COLOR } from "@/common/theme/brandRamp";

/* Ambika Gold Finance — single source of truth for every brand string and
 * logo asset in this app.
 *
 * Mirrors frontend/common/config/brand.ts. The two are separate files because
 * the apps do not share a package, but they must stay in step: the printed
 * pledge slip and statement are generated on both web and mobile and are
 * expected to come out identical.
 */

export const BRAND = {
  /** Display name for chrome and drawer footers. */
  name: "Ambika Gold Finance",
  /** Compact form for tight spots — tab titles, headers, splash. */
  shortName: "Ambika",
  /** Full legal name — print headers, copyright, payment sheets. */
  legalName: "Ambika Gold Finance",
  descriptor: "Gold Loans & Finance",
  /* Gujarat money-lender registration — same values as the web BRAND
   * (frontend/product/config/brand.ts) and the backend pledge agreement. */
  kmlReg: "GMLVAL2627000029",
  kmlRegLabel: "Reg. No: GMLVAL2627000029",
  phones: ["+91 9000012345", "+91 9000067890"],
} as const;

/** `+91 9000012345 | +91 9000067890` — the wordmark's own separator style. */
export const BRAND_PHONES = BRAND.phones.join("  |  ");

/* Printed documents are rendered as standalone HTML by expo-print, where the
 * app's theme object does not exist — so those templates need literal hex.
 * EXACTLY the web app's PRINT_COLORS (frontend/product/config/brand.ts), so a
 * slip printed from mobile matches one printed from the web. */
export const PRINT_COLORS = {
  brand: "#c9971c", // --gold
  brandDeep: "#9a6f0f", // --gold-deep
  tint: "#faf6ec", // --ivory
  accent: "#d4af37", // --gold-mid
  ink: "#3a3325", // --ink
  muted: "#8a7d5a", // --muted
  line: "#e8dcba", // --line
};

export type PrintColors = typeof PRINT_COLORS;

/* --- Per-business identity for print templates -----------------------------
 *
 * Mirrors printBrand()/printColors() in frontend/common/config/brand.ts. A
 * printed pledge slip must carry the business's own legal name and
 * money-lending registration, not CloudHouse's — printing the vendor's
 * registration on a borrower's paperwork would be wrong legally, not just
 * cosmetically.
 *
 * Held in module state rather than React context because the templates are
 * plain string builders, not components. Written by ThemeProvider on every
 * branding load (see setPrintProfile there).
 */
export type PrintProfile = {
  name: string;
  legalName: string;
  kmlRegNo: string;
  contactPhone: string;
  policy: string;
  addressLine: string;
  brandColor: string;
};

let printProfile: PrintProfile | null = null;

export function setPrintProfile(profile: PrintProfile | null): void {
  printProfile = profile;
}

/** The signed-in business's document policy ("kml" | "gml" | "tml"), "" until its profile loads. */
export function printPolicy(): string {
  return printProfile?.policy || "";
}

export type PrintBrand = {
  name: string;
  legalName: string;
  kmlRegNo: string;
  kmlRegLabel: string;
  addressLine: string;
  /* The business's own contact number(s) once its profile is loaded (empty if
   * it set none — never the vendor's numbers, which would send its borrowers
   * to us); CloudHouse's numbers only while no profile is loaded at all. */
  phones: string;
};

/* Falls back FIELD BY FIELD rather than all-or-nothing: a business that has a
 * legal name but no registration number on file should print its own name,
 * not revert wholesale to CloudHouse's. */
export function printBrand(): PrintBrand {
  const p = printProfile;
  return {
    name: p?.name || p?.legalName || BRAND.name,
    legalName: p?.legalName || p?.name || BRAND.legalName,
    kmlRegNo: p?.kmlRegNo || BRAND.kmlReg,
    kmlRegLabel: p?.kmlRegNo ? `${p.policy === "gml" ? "GML" : p.policy === "tml" ? "TML" : "KML"} Reg. No: ${p.kmlRegNo}` : BRAND.kmlRegLabel,
    addressLine: p?.addressLine || "",
    phones: p ? p.contactPhone : BRAND_PHONES,
  };
}

/* Fixed Ambika palette, like the web: a business's stored brand colour does
 * not re-tint printouts. */
export function printColors(): PrintColors {
  return PRINT_COLORS;
}

/** The CloudHouse mark, bundled with the app — used on the login screen and
 * in every page header regardless of any tenant logo uploaded on the web. */
export const APP_LOGO = require("../../../assets/ambika.png");
/** The same mark cut out on a transparent background (no white square),
 * for the page headers where it sits straight on the hero gradient. */
export const HEADER_LOGO = require("../../../assets/ambika.png");
