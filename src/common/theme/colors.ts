import { Platform } from "react-native";

// Staff app palette — the maroon theme from ui-demos/staff-app-prototype.html
// (its `:root` block). That prototype is the source of truth for the staff UI:
// do not invent colours in screens/components, import from here instead.
//
// The palette is fixed for every business — per-tenant brand tinting was
// removed from the staff app with the prototype redesign, so these values can
// be imported directly or read through useTheme().colors interchangeably.
//
// Key names are the ROLE each colour plays (the mobile layout's own names),
// mapped onto the web tokens noted beside each value.
export const colors = {
  brandDeep: "#9a6f0f", // --gold-deep
  brand: "#c9971c", // --gold
  brandMid: "#d4af37", // --gold-mid
  brandLight: "#eccd6f", // --gold-light
  brandPale: "#f7e9c4", // --gold-pale
  brandFaint: "#fbf6e9", // web faint gold tint

  nav: "#1d1913", // .side gradient (bottom)
  nav2: "#262118", // .side gradient (top)

  accent: "#d4af37", // --gold-mid
  accentDeep: "#9a6f0f", // --gold-deep
  accentPale: "#f7e9c4", // --gold-pale

  ink: "#3a3325", // --ink
  muted: "#8a7d5a", // --muted
  // lighter than muted so empty-field hints read as hints, not as typed values
  placeholder: "#b8ab88",

  bg: "#faf6ec", // --ivory
  card: "#fffdf7", // --card
  line: "#e8dcba", // --line

  green: "#4d7c2a", // --green
  greenBg: "#eef4e2", // --green-bg
  red: "#a3372a", // --red
  redBg: "#fbeae6", // --red-bg
  amber: "#a06d08", // --amber
  amberBg: "#faf0d4", // --amber-bg
  blue: "#3b5f7a", // --blue
  blueBg: "#e8f0f6", // --blue-bg
  info: "#3b5f7a", // --blue
  infoBg: "#e8f0f6", // --blue-bg
};

export type Colors = { [K in keyof typeof colors]: string };

export type StatusTone = "green" | "red" | "amber" | "info" | "brand" | "muted";

// Maps onto the prototype's four chip styles: .status-active (green),
// .status-overdue (red), .status-due (amber), .status-closed (faint/muted).
export function statusColors(tone: StatusTone, c: Colors = colors): { fg: string; bg: string } {
  switch (tone) {
    case "green":
      return { fg: c.green, bg: c.greenBg };
    case "red":
      return { fg: c.red, bg: c.redBg };
    case "amber":
      return { fg: c.amber, bg: c.amberBg };
    case "info":
      return { fg: c.blue, bg: c.blueBg };
    case "brand":
      return { fg: c.brandDeep, bg: c.brandPale };
    default:
      return { fg: c.muted, bg: c.brandFaint };
  }
}

// Text-selection highlight. Android paints the highlight in exactly this colour behind the text, and the 30% brand
// red read as dark red there, making selected text hard to read — so it gets a light rose tint that dark text stays
// legible on. iOS uses this colour as the tint for the caret and handles and fades the highlight itself, so it keeps
// the brand colour (a pale tint would make the caret all but invisible).
export const SELECTION_COLOR = Platform.OS === "ios" ? "#8a2035" : "#f2cdd4";
