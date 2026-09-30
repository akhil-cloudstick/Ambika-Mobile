// Staff app palette. Layout/structure follows the prototype redesign
// (ui-demos/staff-app-prototype.html), but the VALUES are the Ambika Gold
// Finance theme — ported from frontend/app/app/app.css ":root". Keep them in
// sync with that file; do not invent colours in screens/components, import
// from here instead.
//
// Key names are the ROLE each colour plays, not its hue, so a re-theme stays
// a values-only change: `brand` is the primary (buttons, links, active
// state); `nav`/`nav2` are the dark grounds; `accent` is rationed.
//
// The brand ramp mirrors the web app's six derived steps for seed #c9971c.
// `brand` is darker than that raw gold on purpose — it is text and button
// fill and must clear 4.5:1; the undarkened gold lives on brandMid/
// brandLight, which are fills rather than text.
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
  blue: "#1d6fd8",
  blueBg: "#e6f0fd",
  // Teal rather than blue, so an "informational" tone cannot be mistaken for
  // a brand tone at a glance.
  info: "#0e7490",
  infoBg: "#e0f2f7",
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
