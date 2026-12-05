import React from "react";
import { View, StyleSheet } from "react-native";

import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

// Eased stops (not a straight 2-stop ramp) so there's no visible band where the fade ends.
const EASE_STOPS = [0, 0.14, 0.32, 0.52, 0.72, 0.9, 1];
const OPACITY_STOPS = [1, 0.9, 0.72, 0.5, 0.28, 0.1, 0];

type EdgeFadeProps = {
  position: "top" | "bottom";
  height: number;
  /** The screen's background — the fade dissolves content into this colour. */
  color: string;
  /** Height (px, from the edge) that stays fully opaque — e.g. the status-bar inset. */
  solid?: number;
};

// Content scrolling under the status bar / floating tab bar dissolves into the page colour; never intercepts touches.
export function EdgeFade({ position, height, color, solid = 0 }: EdgeFadeProps) {
  const s = Math.min(0.9, Math.max(0, solid / height));
  const stops = EASE_STOPS.map((t, i) => ({ offset: s + (1 - s) * t, opacity: OPACITY_STOPS[i] }));
  // The bottom fade runs the other way (opaque at the edge).
  const ordered =
    position === "top"
      ? [{ offset: 0, opacity: 1 }, ...stops]
      : [...stops.map((st) => ({ offset: 1 - st.offset, opacity: st.opacity })).reverse(), { offset: 1, opacity: 1 }];
  const id = `edge-${position}`;

  return (
    <View pointerEvents="none" style={[styles.wrap, position === "top" ? styles.top : styles.bottom, { height }]}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            {ordered.map((st, i) => (
              <Stop key={i} offset={String(st.offset)} stopColor={color} stopOpacity={st.opacity} />
            ))}
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 0, right: 0, zIndex: 5, elevation: 5 },
  top: { top: 0 },
  bottom: { bottom: 0 },
});
