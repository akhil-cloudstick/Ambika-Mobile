import React, { useEffect, useState } from "react";
import { Animated, Easing, Image, StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Rect, Stop } from "react-native-svg";
import { StatusBar } from "expo-status-bar";

// "Midnight Gold" splash — the animated hand-off from the native splash.
//
// The native splash (app.json: expo-splash-screen) is the medallion
// (assets/splash-medallion.png, MEDAL wide) centred on solid MIDNIGHT.base.
// This starts in exactly that state, so there's no jump when the native one
// hides, then:
//   1. the warm radial background, gold glow and thin ring fade in,
//   2. the medallion gives a small pop while a gold light circles the ring,
//   3. "AMBIKA" and "GOLD FINANCE" rise in, then the tagline fades in,
//   4. once the intro has played (and `hold` is false) the splash fades and
//      lifts slightly, revealing the app.
// Everything runs on the native driver.
//
// The wording matches the bundled logo artwork (assets/ambika.png), which is
// what the medallion is cut from — so it is fixed here rather than read from
// BRAND. If the logo changes, regenerate assets/splash-medallion.png (the
// emblem cropped into a transparent-cornered circle) to match.

const MIDNIGHT = {
  base: "#1D1913", // native splash background — must match app.json
  centre: "#2E2618",
  edge: "#120F0A",
  glow: "#C9971C",
  ringLight: "#F1D488",
  ring: "rgba(241,212,136,0.35)",
  name: "#E8C766",
  sub: "#E9D7A8",
  tagline: "rgba(233,215,168,0.62)",
};

const MEDAL = 184; // matches app.json expo-splash-screen imageWidth
const BOX = 224; // medallion + the rotating light ring around it
const TEXT_BLOCK_H = 112;
const MEDALLION = require("../../../../assets/splash-medallion.png");

type AnimatedSplashProps = {
  onReady: () => void;
  onDone: () => void;
  /** Keep the splash up (after the intro) until this turns false. */
  hold?: boolean;
};

export function AnimatedSplash({ onReady, onDone, hold = false }: AnimatedSplashProps) {
  const [bg] = useState(() => new Animated.Value(0));
  const [pop] = useState(() => new Animated.Value(0));
  const [spin] = useState(() => new Animated.Value(0));
  const [name] = useState(() => new Animated.Value(0));
  const [sub] = useState(() => new Animated.Value(0));
  const [tag] = useState(() => new Animated.Value(0));
  const [exit] = useState(() => new Animated.Value(0));
  const [laidOut, setLaidOut] = useState(false);
  const [introDone, setIntroDone] = useState(false);

  useEffect(() => {
    if (!laidOut) return;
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
    // A short beat after the tagline lands before the splash may leave.
    const seq = Animated.sequence([intro, Animated.delay(380)]);
    seq.start(({ finished }) => finished && setIntroDone(true));
    return () => {
      seq.stop();
      ring.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [laidOut]);

  useEffect(() => {
    if (!introDone || hold) return;
    const out = Animated.timing(exit, { toValue: 1, duration: 520, easing: Easing.bezier(0.65, 0, 0.35, 1), useNativeDriver: true });
    out.start(({ finished }) => finished && onDone());
    return () => out.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [introDone, hold]);

  const rise = (v: Animated.Value, from = 12) => ({
    opacity: v,
    transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        s.root,
        {
          opacity: exit.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
          transform: [{ scale: exit.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] }) }],
        },
      ]}
      onLayout={() => {
        // Our first frame now matches the native splash — hide it.
        if (!laidOut) {
          setLaidOut(true);
          onReady();
        }
      }}
    >
      <StatusBar style="light" />

      {/* Warm radial background + the gold glow behind the medallion, fading
          in over the native splash's solid colour. */}
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: bg }]}>
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient id="midnightBg" cx="50%" cy="42%" rx="90%" ry="62%">
              <Stop offset="0" stopColor={MIDNIGHT.centre} />
              <Stop offset="0.55" stopColor={MIDNIGHT.base} />
              <Stop offset="1" stopColor={MIDNIGHT.edge} />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#midnightBg)" />
        </Svg>
      </Animated.View>

      <View style={s.center}>
        <View style={s.box}>
          {/* glow */}
          <Animated.View style={[s.glow, { opacity: bg }]}>
            <Svg width={360} height={360}>
              <Defs>
                <RadialGradient id="glowFill" cx="50%" cy="50%" r="50%">
                  <Stop offset="0" stopColor={MIDNIGHT.glow} stopOpacity="0.4" />
                  <Stop offset="0.65" stopColor={MIDNIGHT.glow} stopOpacity="0" />
                </RadialGradient>
              </Defs>
              <Circle cx={180} cy={180} r={180} fill="url(#glowFill)" />
            </Svg>
          </Animated.View>

          {/* thin static ring + a light that travels around it */}
          <Animated.View style={[StyleSheet.absoluteFill, s.centerFill, { opacity: bg }]}>
            <View style={s.ring} />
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
                  <Stop offset="0" stopColor={MIDNIGHT.ringLight} stopOpacity="0" />
                  <Stop offset="1" stopColor={MIDNIGHT.ringLight} stopOpacity="1" />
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

          {/* medallion — exactly where the native splash drew it */}
          <Animated.View
            style={{ transform: [{ scale: pop.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.05, 1] }) }] }}
          >
            <Image source={MEDALLION} style={{ width: MEDAL, height: MEDAL }} resizeMode="contain" />
          </Animated.View>
        </View>

        <View style={s.textBlock}>
          <Animated.Text allowFontScaling={false} style={[s.name, rise(name)]}>
            AMBIKA
          </Animated.Text>
          <Animated.Text allowFontScaling={false} style={[s.sub, rise(sub, 8)]}>
            GOLD FINANCE
          </Animated.Text>
        </View>
      </View>

      <Animated.Text allowFontScaling={false} style={[s.tagline, { opacity: tag }]}>
        TRUST · VALUE · GROWTH
      </Animated.Text>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  root: { zIndex: 200000, elevation: 200000, backgroundColor: MIDNIGHT.base, alignItems: "center", justifyContent: "center" },
  // Medallion centred on screen like the native splash; the text sits below
  // it in a fixed-height block balanced by equal padding on top.
  center: { alignItems: "center", paddingTop: TEXT_BLOCK_H },
  box: { width: BOX, height: BOX, alignItems: "center", justifyContent: "center" },
  centerFill: { alignItems: "center", justifyContent: "center" },
  glow: { position: "absolute", width: 360, height: 360, left: (BOX - 360) / 2, top: (BOX - 360) / 2 },
  ring: { width: BOX - 16, height: BOX - 16, borderRadius: (BOX - 16) / 2, borderWidth: 1, borderColor: MIDNIGHT.ring },
  textBlock: { height: TEXT_BLOCK_H, alignItems: "center", paddingTop: 26 },
  name: {
    fontFamily: "Cinzel_700Bold",
    fontSize: 34,
    letterSpacing: 6,
    color: MIDNIGHT.name,
    textShadowColor: "rgba(201,151,28,0.55)",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 14,
  },
  sub: { marginTop: 6, fontFamily: "Cinzel_600SemiBold", fontSize: 13, letterSpacing: 4, color: MIDNIGHT.sub },
  tagline: { position: "absolute", bottom: 64, fontFamily: "Jost_700Bold", fontSize: 11, letterSpacing: 3, color: MIDNIGHT.tagline },
});
