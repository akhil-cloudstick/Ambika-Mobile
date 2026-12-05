import { useEffect, useMemo, useRef } from "react";
import { Animated, Dimensions, Easing, StyleSheet, View } from "react-native";
import { useRouter, useSegments } from "expo-router";
import { Tabs } from "expo-router/js-tabs";
import { PanGestureHandler, State } from "react-native-gesture-handler";
import { colors } from "@/common/theme/tokens";
import { AppTabBar, animateTabTo, dragTabTo } from "@/common/components/layout/AppTabBar";

import type { Href } from "expo-router";
import type { GestureResponderEvent } from "react-native";
import type { GestureEvent, HandlerStateChangeEvent, PanGestureHandlerEventPayload } from "react-native-gesture-handler";

// --- Constants ---

// Left-to-right order of the tab bar; swiping steps through it.
const SWIPE_TABS: [route: string, href: Href][] = [
  ["index", "/(tabs)"],
  ["loans", "/(tabs)/loans"],
  ["payments", "/(tabs)/payments"],
  ["documents", "/(tabs)/documents"],
  ["more", "/(tabs)/more"],
];

const SWIPE_DISTANCE = 60;
const SLIDE_TIMING = { duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true };
const SWIPE_VELOCITY = 600;
// Pan activation distance; subtracted from the offset so the page doesn't jump when the drag takes over.
// Kept above the native scroll slop so horizontal lists (the loan carousel) claim their drags first.
const ACTIVATE_X = 16;
// Fastest finish for a hard fling.
const MIN_FINISH_MS = 140;

// --- Types ---

type SlideProps = {
  current: { progress: { interpolate: (config: { inputRange: number[]; outputRange: number[] }) => Animated.AnimatedInterpolation<number> } };
};

// --- Helpers ---

// Segments look like ["(tabs)"] (Home), ["(tabs)", "loans"], or ["(tabs)", "loans", "[id]"] for a pushed detail.
function currentTabIndex(segments: string[]): number {
  const name = segments[1] ?? "index";
  const isNested = segments[2] !== undefined && segments[2] !== "index";
  if (isNested) return -1;
  return SWIPE_TABS.findIndex(([route]) => route === name);
}

// AppTabBar floats over the scenes, so each screen reserves room for it via Page/usePageInsets.
export default function TabsLayout() {
  const router = useRouter();
  const segments = useSegments() as string[];
  const index = currentTabIndex(segments);
  const width = Dimensions.get("window").width;

  // The one source of truth for where the tab pages sit: a fractional tab index (1.4 = 40% of the way from Loans to
  // Payments). Every tab page is placed from it, so the navigator committing a switch never moves anything; earlier the
  // navigator's own transition and the drag each moved half the distance and a frame of skew between them made the
  // incoming page jump.
  const pager = useRef(new Animated.Value(Math.max(index, 0))).current;
  // The tab the pager is resting on or heading to; ahead of `index` while a swipe's navigation is still rendering.
  const pagerTarget = useRef(Math.max(index, 0));
  const dragBase = useRef(0);
  // Built once so a re-render doesn't re-attach the native animation nodes.
  const tabSlides = useMemo(
    () =>
      SWIPE_TABS.map((_, tab) =>
        pager.interpolate({ inputRange: [tab - 1, tab, tab + 1], outputRange: [width, 0, -width], extrapolate: "extend" })
      ),
    [pager, width]
  );
  const touchStart = useRef({ x: 0, y: 0 });

  // Follows navigation that came from neither a swipe nor the navbar (links, back). Navbar taps call slideTo directly
  // via AppTabBar's onSelect, so the pages start with the highlight instead of after the navigation renders.
  useEffect(() => {
    if (index < 0 || index === pagerTarget.current) return;
    slideTo(index);
  }, [index]);

  function slideTo(tab: number, duration = SLIDE_TIMING.duration) {
    pagerTarget.current = tab;
    Animated.timing(pager, { ...SLIDE_TIMING, toValue: tab, duration }).start();
    animateTabTo(tab);
  }

  // Past the first or last tab the drag only rubber-bands.
  function clampPosition(position: number) {
    const last = SWIPE_TABS.length - 1;
    if (position < 0) return position * 0.2;
    if (position > last) return last + (position - last) * 0.2;
    return position;
  }

  function positionFor(translationX: number) {
    const offset = Math.abs(translationX) > ACTIVATE_X ? translationX - Math.sign(translationX) * ACTIVATE_X : 0;
    return clampPosition(dragBase.current - offset / width);
  }

  // Animated.event isn't accepted by the gesture handler on the new architecture, so forward the offset by hand.
  function handleGestureEvent({ nativeEvent }: GestureEvent<PanGestureHandlerEventPayload>) {
    const position = positionFor(nativeEvent.translationX);
    pager.setValue(position);
    dragTabTo(position);
  }

  // Tab k sits (k - pager) widths to the right. Reminders has no slot, so it keeps the navigator's own slide and is
  // hidden unless it is the open route (otherwise it would share Loans' spot to the right of Home).
  function slideFor(tab: number | null) {
    if (tab === null) {
      return ({ current }: SlideProps) => ({
        sceneStyle: {
          opacity: index < 0 ? 1 : 0,
          transform: [{ translateX: current.progress.interpolate({ inputRange: [-1, 0, 1], outputRange: [-width, 0, width] }) }],
        },
      });
    }
    return () => ({ sceneStyle: { transform: [{ translateX: tabSlides[tab] }] } });
  }

  function handleStateChange({ nativeEvent }: HandlerStateChangeEvent<PanGestureHandlerEventPayload>) {
    const from = pagerTarget.current;
    if (nativeEvent.state === State.BEGAN) {
      // Native-driven values don't report their live position back to JS, so a drag always starts from the target tab.
      dragBase.current = from;
      return;
    }
    if (nativeEvent.state === State.CANCELLED || nativeEvent.state === State.FAILED) {
      slideTo(from);
      return;
    }
    if (nativeEvent.state !== State.END) return;

    const { translationX, velocityX } = nativeEvent;
    const goNext = translationX < -SWIPE_DISTANCE || velocityX < -SWIPE_VELOCITY;
    const goPrev = translationX > SWIPE_DISTANCE || velocityX > SWIPE_VELOCITY;
    const target = goNext ? from + 1 : goPrev ? from - 1 : from;
    if (target === from || target < 0 || target >= SWIPE_TABS.length) {
      slideTo(from);
      return;
    }
    // A hard fling finishes faster; the pages keep moving while the navigation renders.
    const remaining = Math.abs(target - positionFor(translationX)) * width;
    const speed = Math.abs(velocityX);
    const duration = speed > 0 ? Math.min(Math.max((remaining / speed) * 1000 * 2, MIN_FINISH_MS), SLIDE_TIMING.duration) : SLIDE_TIMING.duration;
    slideTo(target, duration);
    router.navigate(SWIPE_TABS[target][1]);
  }

  // Claim a clearly horizontal drag from any child Pressable so lifting the finger doesn't also tap a card or button.
  function handleMoveCapture(e: GestureResponderEvent) {
    if (index < 0) return false;
    const dx = Math.abs(e.nativeEvent.pageX - touchStart.current.x);
    const dy = Math.abs(e.nativeEvent.pageY - touchStart.current.y);
    return dx > ACTIVATE_X && dx > dy * 1.5;
  }

  function handleStartCapture(e: GestureResponderEvent) {
    touchStart.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
    return false;
  }

  return (
    <PanGestureHandler
      enabled={index >= 0}
      activeOffsetX={[-ACTIVATE_X, ACTIVATE_X]}
      failOffsetY={[-18, 18]}
      onGestureEvent={handleGestureEvent}
      onHandlerStateChange={handleStateChange}
    >
      <View
        style={styles.flex}
        onStartShouldSetResponderCapture={handleStartCapture}
        onMoveShouldSetResponderCapture={handleMoveCapture}
      >
      <Tabs
        detachInactiveScreens={false}
        tabBar={(props) => <AppTabBar {...props} onSelect={slideTo} />}
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: colors.bg },
          popToTopOnBlur: true,
          // Mount every tab up front so a switch only reveals a ready scene; mounting on demand
          // blocks the JS thread and delays the tab bar's active-state animation behind the page.
          lazy: false,
          animation: "shift",
          transitionSpec: {
            animation: "timing",
            config: { duration: SLIDE_TIMING.duration, easing: SLIDE_TIMING.easing },
          },
        }}
      >
        <Tabs.Screen name="index" options={{ title: "Home", sceneStyleInterpolator: slideFor(0) }} />
        <Tabs.Screen name="loans" options={{ title: "Loans", sceneStyleInterpolator: slideFor(1) }} />
        <Tabs.Screen name="payments" options={{ title: "Payments", sceneStyleInterpolator: slideFor(2) }} />
        <Tabs.Screen name="documents" options={{ title: "Documents", sceneStyleInterpolator: slideFor(3) }} />
        <Tabs.Screen name="more" options={{ title: "Profile", sceneStyleInterpolator: slideFor(4) }} />
        {/* Opened from Home's header, so it gets no tab-bar slot. */}
        <Tabs.Screen name="reminders" options={{ href: null, sceneStyleInterpolator: slideFor(null) }} />
      </Tabs>
      </View>
    </PanGestureHandler>
  );
}

// --- Styles ---

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
});
