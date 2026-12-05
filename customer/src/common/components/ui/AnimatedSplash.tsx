import React, { useEffect, useState } from "react";
import { Animated, Easing, Image, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";

import Svg, { Circle, Defs, LinearGradient, RadialGradient, Rect, Stop } from "react-native-svg";

import { colors, fontSize, fonts, spacing, radius } from "@/common/theme/tokens";

// --- Constants ---

// Starts exactly like the native splash (app.json expo-splash-screen) so its hand-off doesn't jump.
const MEDAL = 184; // matches app.json expo-splash-screen imageWidth
const BOX = 224;
const GLOW = 360;
const TEXT_BLOCK_H = 112;
// Wording matches assets/ambika.png; regenerate assets/splash-medallion.png if the logo changes.
const MEDALLION = require("../../../../assets/splash-medallion.png");

// --- Types ---

type AnimatedSplashProps = {
  onReady: () => void;
  onDone: () => void;
  /** Keep the splash up (after the intro) until this turns false. */
  hold?: boolean;
};

// --- Helpers ---

function rise(v: Animated.Value, from = 12) {
  return {
    opacity: v,
    transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }],
  };
}

// --- Component ---

export function AnimatedSplash({ onReady, onDone, hold = false }: AnimatedSplashProps) {
  const [bg] = useState(() => new Animated.Value(0));
  const [pop] = useState(() => new Animated.Value(0));
  const [spin] = useState(() => new Animated.Value(0));
  const [name] = useState(() => new Animated.Value(0));
  const [sub] = useState(() => new Animated.Value(0));
  const [tag] = useState(() => new Animated.Value(0));
  const [exit] = useState(() => new Animated.Value(0));
  const [isLaidOut, setIsLaidOut] = useState(false);
  const [isIntroDone, setIsIntroDone] = useState(false);

  useEffect(() => {
    if (!isLaidOut) return;
    const ease = Easing.bezier(0.22, 1, 0.36, 1);
    const at = (ms: number, a: Animated.CompositeAnimation) => Animated.sequence([Animated.delay(ms), a]);
    const intro = Animated.parallel([
      Animated.timing(bg, { toValue: 1, duration: 480, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      at(120, Animated.timing(pop, { toValue: 1, duration: 640, easing: Easing.bezier(0.34, 1.56, 0.64, 1), useNativeDriver: true })),
      at(420, Animated.timing(name, { toValue: 1, duration: 700, easing: ease, useNativeDriver: true })),
      at(680, Animated.timing(sub, { toValue: 1, duration: 600, easing: ease, useNativeDriver: true })),
      at(940, Animated.timing(tag, { toValue: 1, duration: 520, easing: Easing.out(Easing.quad), useNativeDriver: true })),
    ]);
    const ring = Animated.loop(
      Animated.timing(spin, { toValue: 1, duration: 2600, easing: Easing.linear, useNativeDriver: true })
    );
    ring.start();
    const seq = Animated.sequence([intro, Animated.delay(380)]);
    seq.start(({ finished }) => finished && setIsIntroDone(true));
    return () => {
      seq.stop();
      ring.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLaidOut]);

  useEffect(() => {
    if (!isIntroDone || hold) return;
    const out = Animated.timing(exit, { toValue: 1, duration: 520, easing: Easing.bezier(0.65, 0, 0.35, 1), useNativeDriver: true });
    out.start(({ finished }) => finished && onDone());
    return () => out.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isIntroDone, hold]);

  // Our first frame now matches the native splash, so it can hide.
  function handleLayout() {
    if (isLaidOut) return;
    setIsLaidOut(true);
    onReady();
  }

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        styles.root,
        {
          opacity: exit.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
          transform: [{ scale: exit.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] }) }],
        },
      ]}
      onLayout={handleLayout}
    >
      <StatusBar style="light" />

      <Animated.View style={[StyleSheet.absoluteFill, { opacity: bg }]}>
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient id="midnightBg" cx="50%" cy="42%" rx="90%" ry="62%">
              <Stop offset="0" stopColor={colors.splashCentre} />
              <Stop offset="0.55" stopColor={colors.splashBase} />
              <Stop offset="1" stopColor={colors.splashEdge} />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#midnightBg)" />
        </Svg>
      </Animated.View>

      <View style={styles.center}>
        <View style={styles.box}>
          <Animated.View style={[styles.glow, { opacity: bg }]}>
            <Svg width={GLOW} height={GLOW}>
              <Defs>
                <RadialGradient id="glowFill" cx="50%" cy="50%" r="50%">
                  <Stop offset="0" stopColor={colors.splashGlow} stopOpacity="0.4" />
                  <Stop offset="0.65" stopColor={colors.splashGlow} stopOpacity="0" />
                </RadialGradient>
              </Defs>
              <Circle cx={GLOW / 2} cy={GLOW / 2} r={GLOW / 2} fill="url(#glowFill)" />
            </Svg>
          </Animated.View>

          <Animated.View style={[StyleSheet.absoluteFill, styles.centerFill, { opacity: bg }]}>
            <View style={styles.ring} />
          </Animated.View>
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              {
                opacity: bg,
                transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] }) }],
              },
            ]}
          >
            <Svg width={BOX} height={BOX}>
              <Defs>
                <LinearGradient id="arc" x1="0" y1="0" x2="1" y2="0">
                  <Stop offset="0" stopColor={colors.splashRingLight} stopOpacity="0" />
                  <Stop offset="1" stopColor={colors.splashRingLight} stopOpacity="1" />
                </LinearGradient>
              </Defs>
              <Circle
                cx={BOX / 2}
                cy={BOX / 2}
                r={BOX / 2 - 2}
                stroke="url(#arc)"
                strokeWidth={3}
                strokeLinecap="round"
                fill="none"
                strokeDasharray={`${Math.PI * (BOX - 4) * 0.22} ${Math.PI * (BOX - 4)}`}
              />
            </Svg>
          </Animated.View>

          {/* Medallion sits exactly where the native splash drew it. */}
          <Animated.View
            style={{ transform: [{ scale: pop.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.05, 1] }) }] }}
          >
            <Image source={MEDALLION} style={styles.medal} resizeMode="contain" />
          </Animated.View>
        </View>

        <View style={styles.textBlock}>
          <Animated.Text allowFontScaling={false} style={[styles.name, rise(name)]}>
            AMBIKA
          </Animated.Text>
          <Animated.Text allowFontScaling={false} style={[styles.sub, rise(sub, 8)]}>
            GOLD FINANCE
          </Animated.Text>
        </View>
      </View>

      <Animated.Text allowFontScaling={false} style={[styles.tagline, { opacity: tag }]}>
        TRUST · VALUE · GROWTH
      </Animated.Text>
    </Animated.View>
  );
}

// --- Styles ---

const styles = StyleSheet.create({
  // splashBase must match app.json's splash backgroundColor.
  root: { zIndex: 200000, elevation: 200000, backgroundColor: colors.splashBase, alignItems: "center", justifyContent: "center" },
  // Top padding balances the text block so the medallion stays centred like the native splash.
  center: { alignItems: "center", paddingTop: TEXT_BLOCK_H },
  box: { width: BOX, height: BOX, alignItems: "center", justifyContent: "center" },
  centerFill: { alignItems: "center", justifyContent: "center" },
  glow: { position: "absolute", width: GLOW, height: GLOW, left: (BOX - GLOW) / 2, top: (BOX - GLOW) / 2 },
  ring: { width: BOX - 16, height: BOX - 16, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.splashRing },
  medal: { width: MEDAL, height: MEDAL },
  textBlock: { height: TEXT_BLOCK_H, alignItems: "center", paddingTop: spacing.xxl },
  name: {
    fontFamily: fonts.serifBold,
    fontSize: fontSize.display,
    letterSpacing: 6,
    color: colors.splashName,
    textShadowColor: colors.splashTextGlow,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 14,
  },
  sub: { marginTop: spacing.xs, fontFamily: fonts.serif, fontSize: fontSize.md, letterSpacing: 4, color: colors.splashSub },
  tagline: { position: "absolute", bottom: spacing.page, fontFamily: fonts.bodyBold, fontSize: fontSize.xs, letterSpacing: 3, color: colors.splashTagline },
});
