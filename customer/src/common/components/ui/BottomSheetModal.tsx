import React, { createContext, useEffect, useMemo, useRef, useState } from "react";
import { Animated, BackHandler, Easing, Keyboard, Pressable, View, StyleSheet, useWindowDimensions } from "react-native";

import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { nextSheetId, sheetStore } from "@/common/components/ui/SheetHost";

import { colors, radius, spacing } from "@/common/theme/tokens";

import type { LegacyPanGesture as PanGesture } from "react-native-gesture-handler";

// --- Types ---

// Whether the sheet itself is being pulled down / sliding shut. While it is, a scroller inside is held still so the
// list and the sheet don't fight over the same finger. A tiny store so only the scrollers re-render when it flips.
export type ScrollLock = { get: () => boolean; set: (v: boolean) => void; subscribe: (l: () => void) => () => void };

type SheetScrollCtx = { pan: PanGesture; onScroll: (y: number) => void; lock: ScrollLock };

type BottomSheetModalProps = {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  maxHeightPct?: number;
  dragToClose?: boolean;
};

// --- Constants ---

// Quick, critically-damped rise: eases in without overshoot and settles in well under a third of a second.
const OPEN_SPRING = { damping: 34, stiffness: 420, mass: 1, overshootClamping: true, restDisplacementThreshold: 0.5, restSpeedThreshold: 0.5 };
const CLOSE_MS = 180;
const CLOSE_EASE = Easing.bezier(0.4, 0, 0.9, 0.6);
// A drag past this fraction of a short sheet's height (or a quick flick) closes it.
const CLOSE_DISTANCE = 120;
const CLOSE_FRACTION = 0.25;
const FLICK_VELOCITY = 600;

export const SheetScrollContext = createContext<SheetScrollCtx | null>(null);

// Tallest overlay height seen (the full window). Some Android devices resize the window for the keyboard (the
// overlay shrinks by its height), others leave it full height — measuring tells us how much of the lift is real.
let fullOverlayH = 0;

// --- Helpers ---

function createScrollLock(): ScrollLock {
  let locked = false;
  const listeners = new Set<() => void>();
  return {
    get: () => locked,
    set: (v) => {
      if (locked === v) return;
      locked = v;
      listeners.forEach((l) => l());
    },
    subscribe: (l) => {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
  };
}

// --- Component ---

// Ported from mobile/src/common/components/ui/BottomSheetModal.tsx; publishes into SheetHost instead of a native Modal.
// The whole sheet follows a downward drag (a SheetScrollView inside hands over once it is at its top).
export function BottomSheetModal({
  visible,
  onClose,
  children,
  maxHeightPct = 88,
  // Pass false above a scrollable list that can't use SheetScrollView; backdrop and back still close.
  dragToClose = true,
}: BottomSheetModalProps) {
  const insets = useSafeAreaInsets();
  const win = useWindowDimensions();

  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [overlayH, setOverlayH] = useState(0);
  const resizedBy = keyboardHeight && overlayH ? Math.max(0, fullOverlayH - overlayH) : 0;
  const lift = Math.max(0, keyboardHeight - resizedBy);
  const availH = overlayH || win.height;

  const translateY = useRef(new Animated.Value(win.height)).current;
  // The slide covers the sheet's own measured height, so the whole animation is spent on screen.
  const sheetH = useRef(win.height);
  const travel = useRef(new Animated.Value(win.height)).current;
  const backdropOpacity = useRef(
    Animated.divide(translateY, travel).interpolate({ inputRange: [0, 1], outputRange: [1, 0], extrapolate: "clamp" })
  ).current;
  const offscreen = () => sheetH.current + 24;

  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const idRef = useRef<string | undefined>(undefined);
  if (!idRef.current) idRef.current = nextSheetId();
  const id = idRef.current;

  // Set once a drag has committed to closing, so a second touch during the slide-out can't restart a drag.
  const closing = useRef(false);
  const visibleRef = useRef(visible);
  visibleRef.current = visible;
  const [scrollLock] = useState(createScrollLock);
  const scrollY = useRef(0);
  const dragBase = useRef<number | null>(0);

  function handleDismiss() {
    closing.current = true;
    scrollLock.set(true);
    Animated.timing(translateY, { toValue: offscreen(), duration: CLOSE_MS, easing: CLOSE_EASE, useNativeDriver: true }).start(() => {
      closeRef.current();
      // An onClose that declines to close would leave the sheet parked off-screen but mounted; bring it back.
      setTimeout(() => {
        if (!visibleRef.current || !closing.current) return;
        closing.current = false;
        scrollLock.set(false);
        Animated.spring(translateY, { toValue: 0, ...OPEN_SPRING, useNativeDriver: true }).start();
      }, 0);
    });
  }

  // A gesture-handler Pan (not PanResponder), memoized so the native recognizer isn't rebuilt mid-gesture.
  const dragGesture = useMemo(
    () =>
      Gesture.Pan()
        .runOnJS(true)
        .activeOffsetY([-8, 8])
        .failOffsetX([-24, 24])
        .onStart(() => {
          if (closing.current) return;
          translateY.stopAnimation();
          // Only follow the finger from the moment an inner list is back at its top.
          dragBase.current = scrollY.current <= 1 ? 0 : null;
        })
        .onUpdate((e) => {
          if (closing.current) return;
          if (dragBase.current === null) {
            if (scrollY.current > 1) return;
            dragBase.current = e.translationY;
          }
          const d = e.translationY - dragBase.current;
          if (d <= 0) {
            translateY.setValue(0);
            scrollLock.set(false);
            if (scrollY.current > 1) dragBase.current = null;
            return;
          }
          scrollLock.set(true);
          translateY.setValue(d);
        })
        .onEnd((e) => {
          if (closing.current) return;
          const dist = dragBase.current === null ? 0 : e.translationY - dragBase.current;
          dragBase.current = 0;
          if (dist > Math.min(CLOSE_DISTANCE, sheetH.current * CLOSE_FRACTION) || (dist > 24 && e.velocityY > FLICK_VELOCITY)) {
            handleDismiss();
          } else {
            Animated.spring(translateY, { toValue: 0, useNativeDriver: true, bounciness: 4 }).start();
          }
        })
        .onFinalize(() => {
          if (!closing.current) scrollLock.set(false);
        }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const scrollCtx = useMemo<SheetScrollCtx>(
    () => ({ pan: dragGesture, onScroll: (y) => (scrollY.current = y), lock: scrollLock }),
    [dragGesture, scrollLock]
  );

  // Stays mounted after `visible` goes false until the slide-out finishes, so a sheet closed from outside animates away.
  const [mounted, setMounted] = useState(visible);
  const mountedRef = useRef(false);
  // Opening waits for the sheet's first layout so the slide starts from exactly its own height.
  const pendingOpen = useRef(false);

  function runOpen() {
    pendingOpen.current = false;
    Animated.spring(translateY, { toValue: 0, ...OPEN_SPRING, useNativeDriver: true }).start();
  }

  function handleSheetLayout(h: number) {
    if (h <= 0) return;
    sheetH.current = h;
    travel.setValue(h + 24);
    if (pendingOpen.current) {
      translateY.setValue(h + 24);
      runOpen();
    }
  }

  useEffect(() => {
    if (visible) {
      setMounted(true);
      closing.current = false;
      scrollLock.set(false);
      scrollY.current = 0;
      if (mountedRef.current) {
        // Re-opened while still sliding out: reverse from where it is.
        runOpen();
      } else {
        translateY.setValue(offscreen());
        pendingOpen.current = true;
        // Never leave the sheet parked off-screen if a layout event is missed.
        setTimeout(() => pendingOpen.current && runOpen(), 150);
      }
      mountedRef.current = true;
    } else {
      pendingOpen.current = false;
      Animated.timing(translateY, { toValue: offscreen(), duration: CLOSE_MS, easing: CLOSE_EASE, useNativeDriver: true }).start(({ finished }) => {
        if (finished) {
          mountedRef.current = false;
          setMounted(false);
        }
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, translateY]);

  useEffect(() => {
    if (!visible) return;
    const show = Keyboard.addListener("keyboardDidShow", (e) => setKeyboardHeight(e.endCoordinates.height));
    const hide = Keyboard.addListener("keyboardDidHide", () => setKeyboardHeight(0));
    return () => {
      show.remove();
      hide.remove();
      setKeyboardHeight(0);
    };
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      closeRef.current();
      return true;
    });
    return () => sub.remove();
  }, [visible]);

  useEffect(() => {
    if (!mounted) {
      sheetStore.remove(id);
      return;
    }
    const sheet = (
      <Animated.View
        onLayout={(e) => handleSheetLayout(e.nativeEvent.layout.height)}
        style={[
          styles.sheet,
          {
            // With the keyboard up, cap to the space left above it so the sheet can't rise off the top of the screen.
            maxHeight: keyboardHeight ? Math.min(((fullOverlayH || win.height) * maxHeightPct) / 100, availH - lift - insets.top - 8) : `${maxHeightPct}%`,
            marginBottom: lift,
            paddingBottom: keyboardHeight ? spacing.mdPlus : spacing.mdPlus + Math.max(insets.bottom, spacing.smPlus),
            transform: [{ translateY }],
          },
        ]}
      >
        <View style={styles.handleWrap}>
          <View style={styles.handle} />
        </View>
        <SheetScrollContext.Provider value={dragToClose ? scrollCtx : null}>{children}</SheetScrollContext.Provider>
      </Animated.View>
    );

    sheetStore.set(
      id,
      <View
        style={styles.overlay}
        pointerEvents={visible ? "box-none" : "none"}
        onLayout={(e) => {
          fullOverlayH = Math.max(fullOverlayH, e.nativeEvent.layout.height);
          setOverlayH(e.nativeEvent.layout.height);
        }}
      >
        {/* The backdrop is a sibling behind the sheet, not an ancestor, so it can't steal a scrolling child's touches. */}
        <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: backdropOpacity }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={handleDismiss} />
        </Animated.View>
        {dragToClose ? <GestureDetector gesture={dragGesture}>{sheet}</GestureDetector> : sheet}
      </View>
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, visible, maxHeightPct, keyboardHeight, lift, availH, insets.top, win.height, insets.bottom, children, dragGesture, dragToClose, scrollCtx]);

  useEffect(() => () => sheetStore.remove(id), [id]);

  return null;
}

// --- Styles ---

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "flex-end",
  },
  backdrop: { backgroundColor: colors.backdrop },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.bar,
    borderTopRightRadius: radius.bar,
    paddingTop: spacing.xs,
    paddingHorizontal: spacing.xl,
  },
  handleWrap: {
    paddingVertical: spacing.sm,
    marginBottom: spacing.xs,
  },
  handle: {
    alignSelf: "center",
    width: 40,
    height: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.handle,
  },
});
