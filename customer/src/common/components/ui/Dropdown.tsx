import React, { useEffect, useRef, useState } from "react";
import { View, Pressable, ScrollView, StyleSheet, ActivityIndicator, BackHandler, Modal, useWindowDimensions } from "react-native";

import { Icon } from "@/common/components/ui/Icon";
import { nextSheetId, sheetStore } from "@/common/components/ui/SheetHost";
import { ThemedText } from "@/common/components/ui/ThemedText";

import { shadow } from "@/common/theme/shadows";
import { colors, fontSize, fontWeight, radius, sizes, spacing } from "@/common/theme/tokens";

import type { HostInstance, StyleProp, ViewStyle } from "react-native";

// --- Constants ---

const PILL_HEIGHT = 42;
const PILL_HIT_SLOP = { top: (sizes.touch - PILL_HEIGHT) / 2, bottom: (sizes.touch - PILL_HEIGHT) / 2 };
// Longer lists scroll inside the menu rather than running past the edge of the screen.
const MENU_MAX_HEIGHT = 320;
const MENU_COMPACT_WIDTH = 248;
// Below this much room under the trigger the menu opens upward instead, when there is more room above.
const MENU_MIN_ROOM = 200;
const SCREEN_MARGIN = spacing.lg;

// --- Types ---

export type DropdownOption<T> = {
  value: T;
  title: string;
  subtitle?: string;
  /** Status dot colour. */
  dot?: string;
  /** Right-aligned figure, e.g. an amount. */
  trailing?: string;
  /** Group heading shown above this option when it differs from the previous one. */
  group?: string;
};

type Props<T> = {
  options: DropdownOption<T>[];
  value: T | null;
  onChange: (v: T) => void;
  placeholder?: string;
  label?: string;
  loading?: boolean;
  /** Compact pill trigger (filter) instead of the full-width field. */
  compact?: boolean;
  /** Prefix glyph for the compact trigger. */
  icon?: string;
  /** Count bubble on the compact trigger. */
  count?: number;
  style?: StyleProp<ViewStyle>;
  /** Controls the menu from outside, and the parent then owns closing it on a touch elsewhere (the menu has no backdrop
   *  so the page keeps its touches); omit to let it manage itself behind a tap-to-close backdrop. */
  open?: boolean;
  /** Fires when the menu opens/closes. */
  onOpenChange?: (open: boolean) => void;
};

type Anchor = { x: number; y: number; width: number; height: number };

// --- Component ---

// The menu overlays the page pinned to the trigger (no layout shift). It must not be an absolutely positioned child
// overflowing its parent: Android delivers native touches only inside a view's parent bounds, so a menu drawn below its
// container could be tapped but never scrolled. Uncontrolled, it sits in a transparent Modal whose backdrop closes it.
// Controlled, it floats in the root SheetHost without a backdrop, so a scroll on the page starts straight away (the
// parent's touch handler closes the menu) instead of the first touch only closing a Modal.
export function Dropdown<T>({ options, value, onChange, placeholder = "Select", label, loading, compact, icon, count, style, open, onOpenChange }: Props<T>) {
  const { width: screenW, height: screenH } = useWindowDimensions();
  const [isOpenLocal, setIsOpenLocal] = useState(false);
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const triggerRef = useRef<HostInstance>(null);

  const [overlayId] = useState(nextSheetId);

  const isControlled = open !== undefined;
  const isOpen = open ?? isOpenLocal;
  const selected = options.find((o) => o.value === value) ?? null;
  const roomBelow = anchor ? screenH - (anchor.y + anchor.height) - SCREEN_MARGIN : 0;
  const roomAbove = anchor ? anchor.y - SCREEN_MARGIN : 0;
  const opensUp = roomBelow < MENU_MIN_ROOM && roomAbove > roomBelow;
  const menuMaxHeight = Math.min(MENU_MAX_HEIGHT, opensUp ? roomAbove : roomBelow);

  // Measured on every open (the parent can open it too), since the page may have scrolled since the last one.
  useEffect(() => {
    if (!isOpen) {
      setAnchor(null);
      return;
    }
    triggerRef.current?.measureInWindow((x, y, width, height) => setAnchor({ x, y, width, height }));
  }, [isOpen]);

  // Without the Modal's onRequestClose, Android back closes the floating menu rather than leaving the page.
  useEffect(() => {
    if (!isControlled || !isOpen) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      handleToggle(false);
      return true;
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isControlled, isOpen]);

  useEffect(() => () => sheetStore.remove(overlayId), [overlayId]);

  function handleToggle(next: boolean) {
    setIsOpenLocal(next);
    onOpenChange?.(next);
  }

  function handleSelect(next: T) {
    onChange(next);
    handleToggle(false);
  }

  const trigger = compact ? (
    <Pressable
      onPress={() => handleToggle(!isOpen)}
      hitSlop={PILL_HIT_SLOP}
      accessibilityRole="button"
      accessibilityState={{ expanded: isOpen }}
      style={[styles.pill, isOpen && styles.focused]}
    >
      {icon ? <Icon name={icon} size={15} color={colors.ink} strokeWidth={1.9} /> : null}
      <ThemedText style={styles.pillText}>{selected?.title ?? placeholder}</ThemedText>
      {count != null ? (
        <View style={styles.count}>
          <ThemedText style={styles.countText} color={colors.brandInk}>
            {count}
          </ThemedText>
        </View>
      ) : null}
      <View style={isOpen ? styles.caretOpen : null}>
        <Icon name="chevronDown" size={15} color={colors.ink} strokeWidth={1.9} />
      </View>
    </Pressable>
  ) : (
    <Pressable
      onPress={() => handleToggle(!isOpen)}
      accessibilityRole="button"
      accessibilityState={{ expanded: isOpen }}
      style={[styles.field, isOpen && styles.focused]}
    >
      {selected?.dot ? <View style={[styles.dot, styles.dotLarge, { backgroundColor: selected.dot }]} /> : null}
      <View style={styles.body}>
        <ThemedText style={styles.title} color={selected ? colors.ink : colors.muted} numberOfLines={1}>
          {selected?.title ?? placeholder}
        </ThemedText>
        {selected?.subtitle ? (
          <ThemedText style={styles.sub} color={colors.muted} numberOfLines={1}>
            {selected.subtitle}
          </ThemedText>
        ) : null}
      </View>
      {loading ? (
        <ActivityIndicator color={colors.brand} />
      ) : (
        <View style={isOpen ? styles.caretOpen : null}>
          <Icon name="chevronDown" size={18} color={colors.muted} />
        </View>
      )}
    </Pressable>
  );

  const menuPosition: ViewStyle | null = anchor
    ? {
        ...(opensUp ? { bottom: screenH - anchor.y + spacing.xs } : { top: anchor.y + anchor.height + spacing.xs }),
        ...(compact
          ? { right: Math.max(screenW - (anchor.x + anchor.width), 0), width: MENU_COMPACT_WIDTH }
          : { left: anchor.x, width: anchor.width }),
      }
    : null;

  const menu = (
    <View style={[styles.menu, menuPosition]} accessibilityRole="menu">
      <ScrollView style={{ maxHeight: menuMaxHeight }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {options.length === 0 ? (
          <ThemedText style={[styles.sub, styles.empty]} color={colors.muted}>
            Nothing to choose from yet.
          </ThemedText>
        ) : (
          options.map((o, i) => {
            const isSelected = o.value === value;
            const hasGroupHeading = !!o.group && o.group !== options[i - 1]?.group;
            return (
              <React.Fragment key={String(o.value)}>
                {hasGroupHeading ? (
                  <ThemedText style={[styles.group, i > 0 && styles.groupGap]} color={colors.muted}>
                    {o.group!.toUpperCase()}
                  </ThemedText>
                ) : null}
                <Pressable
                  onPress={() => handleSelect(o.value)}
                  accessibilityRole="menuitem"
                  accessibilityState={{ selected: isSelected }}
                  style={[styles.item, isSelected && styles.itemOn]}
                >
                  {o.dot ? <View style={[styles.dot, { backgroundColor: o.dot }]} /> : null}
                  <View style={styles.body}>
                    <ThemedText style={styles.itemTitle} color={isSelected ? colors.brandInk : colors.ink} numberOfLines={1}>
                      {o.title}
                    </ThemedText>
                    {o.subtitle ? (
                      <ThemedText style={styles.sub} color={colors.muted} numberOfLines={1}>
                        {o.subtitle}
                      </ThemedText>
                    ) : null}
                  </View>
                  {o.trailing ? <ThemedText style={styles.trailing}>{o.trailing}</ThemedText> : null}
                  <View style={[styles.check, { opacity: isSelected ? 1 : 0 }]}>
                    <Icon name="check" size={18} color={colors.brandDeep} strokeWidth={2.2} />
                  </View>
                </Pressable>
              </React.Fragment>
            );
          })
        )}
      </ScrollView>
    </View>
  );

  // Re-published on every render while open so the floating menu tracks the current options and selection. Living in
  // SheetHost, its touches never bubble up to the parent's close-on-touch handler.
  useEffect(() => {
    if (isControlled && isOpen && menuPosition) {
      sheetStore.set(
        overlayId,
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          {menu}
        </View>
      );
    } else {
      sheetStore.remove(overlayId);
    }
  });

  return (
    <View style={style}>
      {label ? (
        <ThemedText style={styles.label} color={colors.muted}>
          {label}
        </ThemedText>
      ) : null}
      {/* Kept from the parent's close-on-touch handler, or that would close the menu and the press then reopen it. */}
      <View ref={triggerRef} collapsable={false} onTouchStart={(e) => e.stopPropagation()}>
        {trigger}
      </View>
      {isControlled ? null : (
        <Modal visible={isOpen && !!menuPosition} transparent animationType="none" statusBarTranslucent onRequestClose={() => handleToggle(false)}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => handleToggle(false)} accessibilityLabel="Close menu" />
          {menu}
        </Modal>
      )}
    </View>
  );
}

// --- Styles ---

const styles = StyleSheet.create({
  label: { fontSize: fontSize.sm, fontWeight: fontWeight.bold, marginBottom: spacing.sm },
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    minHeight: 64,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
    paddingHorizontal: spacing.mdPlus,
    paddingVertical: spacing.smPlus,
  },
  focused: { borderColor: colors.brand },
  body: { flex: 1, minWidth: 0 },
  title: { fontSize: fontSize.base, fontWeight: fontWeight.heavy },
  sub: { fontSize: fontSize.sm, fontWeight: fontWeight.medium, marginTop: spacing.hairline },
  empty: { padding: spacing.md },
  caretOpen: { transform: [{ rotate: "180deg" }] },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    height: PILL_HEIGHT,
    paddingLeft: spacing.mdPlus,
    paddingRight: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
    alignSelf: "flex-end",
  },
  pillText: { fontSize: fontSize.md, fontWeight: fontWeight.bold },
  count: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.brandPale,
    alignItems: "center",
    justifyContent: "center",
  },
  countText: { fontSize: fontSize.sm, fontWeight: fontWeight.heavy },
  // Placed in window coordinates by menuPosition, so opening it never pushes the page down.
  menu: {
    position: "absolute",
    padding: spacing.sm,
    borderRadius: radius.tile,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
    ...shadow("md"),
  },
  group: {
    fontSize: fontSize.xs,
    fontWeight: fontWeight.heavy,
    letterSpacing: 0.6,
    paddingHorizontal: spacing.smPlus,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  groupGap: { marginTop: spacing.xs, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: spacing.md },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.smPlus,
    minHeight: 50,
    paddingHorizontal: spacing.smPlus,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
  },
  itemOn: { backgroundColor: colors.brandFaint },
  itemTitle: { fontSize: fontSize.base, fontWeight: fontWeight.bold },
  dot: { width: 8, height: 8, borderRadius: radius.pill },
  dotLarge: { width: 10, height: 10 },
  check: { width: 18 },
  trailing: { fontSize: fontSize.base, fontWeight: fontWeight.heavy },
});
