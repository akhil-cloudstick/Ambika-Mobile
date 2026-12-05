import React from "react";

import Svg, { Circle, Path, Rect } from "react-native-svg";

// Trimmed port of mobile/src/common/components/ui/Icon.tsx; keep `d` strings identical to the source when adding glyphs.
const PATHS: Record<string, React.ReactNode> = {
  home: <Path d="m3 11 9-7 9 7v9h-6v-6h-6v6H3z" />,
  note: (
    <>
      <Rect x="2.5" y="6" width="19" height="12" rx="2" />
      <Circle cx="12" cy="12" r="2.2" />
      <Path d="M6 12h.01M18 12h.01" />
    </>
  ),
  coin: (
    <>
      <Circle cx="12" cy="12" r="8" />
      <Path d="M12 8v8M9.5 10c0-1 1-1.7 2.5-1.7s2.5.7 2.5 1.7-1 1.4-2.5 1.7-2.5.7-2.5 1.7 1 1.7 2.5 1.7 2.5-.7 2.5-1.7" />
    </>
  ),
  doc: (
    <>
      <Path d="M7 3h7l4 4v14H7z" />
      <Path d="M14 3v4h4M10 12h5M10 16h5" />
    </>
  ),
  dots: (
    <>
      <Circle cx="5" cy="12" r="1.4" />
      <Circle cx="12" cy="12" r="1.4" />
      <Circle cx="19" cy="12" r="1.4" />
    </>
  ),
  bell: (
    <>
      <Path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6" />
      <Path d="M10 19a2 2 0 0 0 4 0" />
    </>
  ),
  user: (
    <>
      <Circle cx="12" cy="8" r="4" />
      <Path d="M4 20c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" />
    </>
  ),
  chevronLeft: <Path d="m15 5-7 7 7 7" />,
  clock: (
    <>
      <Circle cx="12" cy="12" r="8.5" />
      <Path d="M12 7.5V12l3 2.5" />
    </>
  ),
  // Pledged Gold rows.
  ornament: (
    <>
      <Circle cx="12" cy="12" r="7.5" />
      <Circle cx="12" cy="12" r="3.2" />
    </>
  ),
  // Request Extension action.
  extension: (
    <>
      <Circle cx="11" cy="13" r="7.5" />
      <Path d="M11 8.5V13l2.5 2" />
      <Path d="M16.5 3.5 19 6l-2.5 2.5M19 6h-5" />
    </>
  ),
  // Request Release action.
  release: (
    <>
      <Rect x="5" y="11" width="12" height="9" rx="2" />
      <Path d="M8 11V8a4 4 0 0 1 7.5-2" />
      <Circle cx="11" cy="15.5" r="1.4" />
    </>
  ),
  logout: (
    <>
      <Path d="M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3" />
      <Path d="M15 16l4-4-4-4" />
      <Path d="M19 12H9" />
    </>
  ),
  // KYC verification (overall status and the Aadhaar row).
  shield: (
    <>
      <Path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" />
      <Path d="M9 12l2 2 4-4" />
    </>
  ),
  // Redesign glyphs (same strokes as the approved HTML mockup), starting with the bottom-bar tabs.
  grid: (
    <>
      <Rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
      <Rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
      <Rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
      <Rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
    </>
  ),
  bag: (
    <>
      <Path d="M4 8h16v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" />
      <Path d="M8 8V7a4 4 0 0 1 8 0v1" />
    </>
  ),
  docs: (
    <>
      <Rect x="8" y="7" width="11" height="14" rx="2" />
      <Path d="M5 17V5a2 2 0 0 1 2-2h8" />
    </>
  ),
  filter: <Path d="M4 6h16M7 12h10M10 18h4" />,
  chevronDown: <Path d="m7 10 5 5 5-5" />,
  chevronRight: <Path d="m9 5 7 7-7 7" />,
  arrowRight: <Path d="M5 12h14M13 6l6 6-6 6" />,
  arrowUp: <Path d="M12 19V5M6 11l6-6 6 6" />,
  external: <Path d="M7 17 17 7M9 7h8v8" />,
  close: <Path d="M6 6l12 12M18 6 6 18" />,
  check: <Path d="m5 12 5 5 9-10" />,
  download: <Path d="M12 4v11M7 10l5 5 5-5M5 20h14" />,
  share: (
    <>
      <Circle cx="18" cy="5" r="2.5" />
      <Circle cx="6" cy="12" r="2.5" />
      <Circle cx="18" cy="19" r="2.5" />
      <Path d="m8.2 10.8 7.6-4.6M8.2 13.2l7.6 4.6" />
    </>
  ),
  lock: (
    <>
      <Rect x="5" y="11" width="14" height="10" rx="2" />
      <Path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
  fingerprint: (
    <Path d="M7.5 4.5A9 9 0 0 1 20.5 12M3.5 9a9 9 0 0 1 1.6-2.6M4 14.5c.5-1 .5-1.8.5-2.5a7.5 7.5 0 0 1 15 0c0 1.3-.1 2.6-.4 3.8M8 12a4 4 0 0 1 8 0c0 3-.6 5.6-1.8 8M12 12c0 3.2-.8 6-2.4 8.5M7.2 18.5c.6-1.1.8-2.2.8-3.5" />
  ),
  alert: (
    <>
      <Circle cx="12" cy="12" r="9" />
      <Path d="M12 7v6M12 16.5v.5" />
    </>
  ),
  calendar: (
    <>
      <Rect x="4" y="5" width="16" height="15" rx="3" />
      <Path d="M4 10h16M9 3v4M15 3v4" />
    </>
  ),
  pen: <Path d="M4 20h16M6 16 16 6l3 3-10 10H6z" />,
  message: <Path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />,
  pin: (
    <>
      <Path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
      <Circle cx="12" cy="9.5" r="2.5" />
    </>
  ),
  idCard: (
    <>
      <Rect x="3" y="5" width="18" height="14" rx="3" />
      <Circle cx="9" cy="12" r="2.5" />
      <Path d="M14 10h4M14 14h3" />
    </>
  ),
  ingot: (
    <>
      <Path d="M3 19l3-7h12l3 7z" />
      <Path d="M7.5 12l2-4.5h5l2 4.5" />
    </>
  ),
  chain: (
    <>
      <Path d="M5 5c0 8 3 13 7 13s7-5 7-13" />
      <Circle cx="12" cy="19" r="2" />
    </>
  ),
  studs: (
    <>
      <Circle cx="8" cy="12" r="3" />
      <Circle cx="16" cy="12" r="3" />
    </>
  ),
};

export type IconName = keyof typeof PATHS;

type IconProps = {
  name: string;
  size?: number;
  color: string;
  strokeWidth?: number;
};

export function Icon({ name, size = 22, color, strokeWidth = 1.7 }: IconProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {PATHS[name] ?? PATHS.doc}
    </Svg>
  );
}
