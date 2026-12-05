import React, { memo, useCallback, useEffect, useRef, useState } from "react";
import { View, Pressable, StyleSheet } from "react-native";

import Animated, { Easing, interpolate, makeMutable, useAnimatedStyle, useDerivedValue, useSharedValue, withTiming } from "react-native-reanimated";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import { Icon } from "@/common/components/ui/Icon";
import { ThemedText } from "@/common/components/ui/ThemedText";
import { shadow } from "@/common/theme/shadows";
import { colors, fontSize, fontWeight, radius, spacing } from "@/common/theme/tokens";

import type { BottomTabBarProps } from "expo-router/js-tabs";

// --- Constants ---

// Floats over the scene; screens reserve room for it via Page/usePageInsets (TAB_BAR_SPACE).
const TABS: [route: string, label: string, icon: string][] = [
  ["index", "Home", "home"],
  ["loans", "Loans", "grid"],
  ["payments", "Payments", "bag"],
  ["documents", "Documents", "docs"],
  ["more", "Profile", "user"],
];

// Same duration and curve as the scene slide in (tabs)/_layout, so the highlight lands with the page.
const TAB_TIMING = { duration: 260, easing: Easing.out(Easing.cubic) };
const LABEL_GAP = spacing.smPlus;

// --- Shared state ---

// Fractional position of the highlight along TABS (1.4 = 40% of the way from Loans to Payments). The tabs layout writes it
// while the pages are dragged, so the bar tracks the finger instead of waiting for the navigation to commit.
const tabPosition = makeMutable(0);
// Fades the highlight out on routes that have no tab slot (reminders).
const tabVisible = makeMutable(1);
let tabTarget = 0;

export function animateTabTo(tab: number) {
  if (tab === tabTarget) return;
  tabTarget = tab;
  tabPosition.value = withTiming(tab, TAB_TIMING);
}

export function dragTabTo(position: number) {
  tabTarget = Number.NaN;
  tabPosition.value = Math.min(Math.max(position, 0), TABS.length - 1);
}

// --- Types ---

type AppTabBarProps = BottomTabBarProps & {
  // Starts the page slide for a tab in the same frame as the highlight, ahead of the navigation render.
  onSelect?: (tab: number) => void;
};

type TabItemProps = {
  tab: number;
  name: string;
  label: string;
  icon: string;
  isActive: boolean;
  onPress: (name: string) => void;
};

// --- Sub-components ---

// Widening the label re-flows the bar each frame, so neighbouring icons glide instead of jumping.
// Memoized with a stable onPress: re-rendering an item (any refresh that re-renders the navigator) re-commits its
// animated views, which could put back an earlier highlight over the one the UI thread has since moved on to.
const TabItem = memo(function TabItem({ tab, name, label, icon, isActive, onPress }: TabItemProps) {
  const [measuredWidth, setMeasuredWidth] = useState(0);
  const progress = useDerivedValue(() => tabVisible.value * Math.max(0, 1 - Math.abs(tabPosition.value - tab)));
  const pressed = useSharedValue(0);

  const itemStyle = useAnimatedStyle(() => ({
    paddingRight: interpolate(progress.value, [0, 1], [spacing.xs, spacing.lg]),
    transform: [{ scale: 1 - pressed.value * 0.06 }],
  }));
  const pillStyle = useAnimatedStyle(() => ({ opacity: progress.value }));
  const dotStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scale: interpolate(progress.value, [0, 1], [0.4, 1]) }],
  }));
  const idleIconStyle = useAnimatedStyle(() => ({
    opacity: 1 - progress.value,
    transform: [{ scale: interpolate(progress.value, [0, 1], [1, 0.8]) }],
  }));
  const activeIconStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scale: interpolate(progress.value, [0, 1], [1.2, 1]) }],
  }));
  const labelStyle = useAnimatedStyle(() => ({
    // Reads the measured width from React state: a shared value written from onLayout didn't re-run this style on first paint.
    width: progress.value * (measuredWidth + LABEL_GAP),
    opacity: interpolate(progress.value, [0.35, 1], [0, 1], "clamp"),
  }), [measuredWidth]);

  function handlePressIn() {
    pressed.value = withTiming(1, { duration: 90 });
  }

  function handlePressOut() {
    pressed.value = withTiming(0, { duration: 160 });
  }

  return (
    <Pressable
      onPress={() => onPress(name)}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      accessibilityRole="tab"
      accessibilityState={{ selected: isActive }}
      accessibilityLabel={label}
      hitSlop={4}
    >
      <Animated.View style={[styles.item, itemStyle]}>
        <Animated.View style={[styles.pill, pillStyle]} pointerEvents="none" />

        <View style={styles.iconSlot}>
          <Animated.View style={[styles.dot, dotStyle]} />
          <Animated.View style={[styles.iconLayer, idleIconStyle]}>
            <Icon name={icon} size={22} color={colors.onGold} strokeWidth={1.6} />
          </Animated.View>
          <Animated.View style={[styles.iconLayer, activeIconStyle]}>
            <Icon name={icon} size={18} color={colors.brandDeep} strokeWidth={2} />
          </Animated.View>
        </View>

        {/* Inner text keeps its natural width so it is revealed, never ellipsized. */}
        <Animated.View style={[styles.labelClip, labelStyle]}>
          <View style={[styles.labelInner, { width: measuredWidth + LABEL_GAP }]}>
            <ThemedText style={styles.label} color={colors.onGold} numberOfLines={1}>
              {label}
            </ThemedText>
          </View>
        </Animated.View>

        {/* Off-layout measurer for the label's natural width. */}
        <View style={styles.measure} pointerEvents="none">
          <ThemedText
            style={styles.label}
            numberOfLines={1}
            onLayout={(e) => {
              setMeasuredWidth(Math.ceil(e.nativeEvent.layout.width));
            }}
          >
            {label}
          </ThemedText>
        </View>
      </Animated.View>
    </Pressable>
  );
});

// --- Main component ---

// Expo Router 58 gives the tab bar an emitter and navigateToTab(routeKey) in place of `navigation`.
export function AppTabBar({ state, emitter, navigateToTab, insets, onSelect }: AppTabBarProps) {
  const activeRouteName = state.routes[state.index]?.name;
  const mounted = useRef(false);

  // Follows navigation from anywhere (back, deep links); a no-op when a press or swipe already started this move.
  useEffect(() => {
    const tab = TABS.findIndex(([name]) => name === activeRouteName);
    tabVisible.value = mounted.current ? withTiming(tab < 0 ? 0 : 1, TAB_TIMING) : tab < 0 ? 0 : 1;
    if (tab < 0) return;
    if (!mounted.current) {
      tabTarget = tab;
      tabPosition.value = tab;
    } else {
      animateTabTo(tab);
    }
    mounted.current = true;
  }, [activeRouteName]);

  function handleTabPress(name: string) {
    const route = state.routes.find((r) => r.name === name);
    if (!route) return;
    const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
    if (event.defaultPrevented) return;
    if (route.name !== activeRouteName) {
      const tab = TABS.findIndex(([tabName]) => tabName === name);
      if (onSelect) onSelect(tab);
      else animateTabTo(tab);
      // Let the bar and pages paint their first frame before the navigation re-render occupies the JS thread.
      requestAnimationFrame(() => navigateToTab(route.key));
    }
  }

  // Stable across renders so the memoized items don't re-render; always calls the latest handler.
  const handleTabPressRef = useRef(handleTabPress);
  handleTabPressRef.current = handleTabPress;
  const handlePress = useCallback((name: string) => handleTabPressRef.current(name), []);

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, spacing.smPlus) + spacing.md }]}>
      <View style={styles.bar}>
        {/* Clipped in its own layer so the bar's shadow isn't clipped with it. */}
        <View style={styles.fill} pointerEvents="none">
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id="tabbarGold" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor={colors.goldStart} />
                <Stop offset="0.55" stopColor={colors.goldMid} />
                <Stop offset="1" stopColor={colors.goldEnd} />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100%" height="100%" fill="url(#tabbarGold)" />
          </Svg>
        </View>

        {TABS.map(([name, label, icon], tab) => (
          <TabItem key={name} tab={tab} name={name} label={label} icon={icon} isActive={name === activeRouteName} onPress={handlePress} />
        ))}
      </View>
    </View>
  );
}

// --- Styles ---

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: spacing.screenX },
  bar: {
    height: 64,
    borderRadius: radius.pill,
    backgroundColor: colors.goldMid,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.sm,
    ...shadow("bar"),
  },
  fill: { ...StyleSheet.absoluteFill, borderRadius: radius.pill, overflow: "hidden" },
  item: { height: 48, borderRadius: radius.pill, flexDirection: "row", alignItems: "center", paddingLeft: spacing.xs },
  pill: { ...StyleSheet.absoluteFill, borderRadius: radius.pill, backgroundColor: colors.tabActivePill },
  iconSlot: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  iconLayer: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  dot: { ...StyleSheet.absoluteFill, borderRadius: radius.pill, backgroundColor: colors.onGold },
  labelClip: { height: 48, overflow: "hidden", justifyContent: "center" },
  labelInner: { paddingLeft: LABEL_GAP, flexDirection: "row" },
  measure: { position: "absolute", left: 0, top: 0, width: 400, flexDirection: "row", opacity: 0 },
  label: { fontWeight: fontWeight.bold, fontSize: fontSize.base },
});
