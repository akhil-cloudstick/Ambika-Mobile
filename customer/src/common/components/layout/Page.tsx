import React from "react";
import { View, ScrollView, StyleSheet, KeyboardAvoidingView, type StyleProp, type ViewStyle } from "react-native";

import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, spacing } from "@/common/theme/tokens";

import { EdgeFade } from "./EdgeFade";

/** Vertical room the floating gold tab bar (AppTabBar) occupies above the safe-area inset. */
export const TAB_BAR_SPACE = 104;

type PageProps = {
  children: React.ReactNode;
  /** false when the screen renders its own FlatList (pass usePageInsets() to it). */
  scroll?: boolean;
  /** false on screens outside the tab navigator (sign-in) — less bottom padding, smaller fade. */
  withTabBar?: boolean;
  background?: string;
  refreshControl?: React.ComponentProps<typeof ScrollView>["refreshControl"];
  contentStyle?: StyleProp<ViewStyle>;
};

/** Padding a screen's own scroller needs so content clears the status bar and the tab bar. */
export function usePageInsets(withTabBar = true) {
  const insets = useSafeAreaInsets();
  return {
    top: insets.top + spacing.xl,
    bottom: (withTabBar ? TAB_BAR_SPACE : spacing.xxxl) + insets.bottom,
    statusBar: insets.top,
  };
}

// Header-less screen shell: content scrolls edge to edge and EdgeFade dissolves it under the status bar and tab bar.
export function Page({ children, scroll = true, withTabBar = true, background = colors.bg, refreshControl, contentStyle }: PageProps) {
  const pad = usePageInsets(withTabBar);

  return (
    <View style={[styles.root, { backgroundColor: background }]}>
      {/* Padding on Android too: edge-to-edge (always on since RN 0.81) makes adjustResize a no-op, so the keyboard would cover the lower fields. */}
      <KeyboardAvoidingView style={styles.root} behavior="padding">
        {scroll ? (
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            refreshControl={refreshControl}
            contentContainerStyle={[styles.content, { paddingTop: pad.top, paddingBottom: pad.bottom }, contentStyle]}
          >
            {children}
          </ScrollView>
        ) : (
          // The child scroller applies usePageInsets() itself so it can scroll under the status bar / tab bar.
          <View style={[styles.root, contentStyle]}>{children}</View>
        )}
      </KeyboardAvoidingView>
      <EdgeFade position="top" height={pad.statusBar + 44} solid={pad.statusBar} color={background} />
      <EdgeFade position="bottom" height={withTabBar ? pad.bottom + 8 : 28} color={background} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: spacing.screenX, flexGrow: 1 },
});
