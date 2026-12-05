import React, { useState } from "react";
import { TextInput, View, StyleSheet } from "react-native";

import { ThemedText } from "@/common/components/ui/ThemedText";

import { colors, fontSize, fontWeight, fonts, radius, sizes, spacing } from "@/common/theme/tokens";

import type { StyleProp, TextInputProps, ViewStyle } from "react-native";

type FocusEvent = Parameters<NonNullable<TextInputProps["onFocus"]>>[0];
type BlurEvent = Parameters<NonNullable<TextInputProps["onBlur"]>>[0];

type Props = TextInputProps & {
  label?: string;
  /** Shown inside the field before the text, e.g. "+91". */
  prefix?: string;
  right?: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
  /** boxed = rounded white field (default); underline = the sign-in screens' line-only field. */
  variant?: "boxed" | "underline";
};

export function GoldTextInput({ label, style, containerStyle, right, prefix, variant = "boxed", onFocus, onBlur, ...rest }: Props) {
  const [isFocused, setIsFocused] = useState(false);

  const isUnderline = variant === "underline";

  function handleFocus(e: FocusEvent) {
    setIsFocused(true);
    onFocus?.(e);
  }

  function handleBlur(e: BlurEvent) {
    setIsFocused(false);
    onBlur?.(e);
  }

  return (
    <View style={[styles.wrap, containerStyle]}>
      {label ? (
        <ThemedText style={isUnderline ? styles.labelUnderline : styles.label} color={colors.muted}>
          {isUnderline ? label.toUpperCase() : label}
        </ThemedText>
      ) : null}
      <View
        style={[
          isUnderline ? styles.lineRow : styles.boxRow,
          isFocused && (isUnderline ? styles.lineFocused : styles.boxFocused),
        ]}
      >
        {prefix ? (
          <ThemedText style={isUnderline ? styles.prefixUnderline : styles.prefix} color={colors.muted}>
            {prefix}
          </ThemedText>
        ) : null}
        <TextInput
          placeholderTextColor={colors.placeholder}
          style={[isUnderline ? styles.inputUnderline : styles.input, style]}
          onFocus={handleFocus}
          onBlur={handleBlur}
          {...rest}
        />
        {right ? <View style={styles.right}>{right}</View> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.mdPlus },
  label: { marginBottom: spacing.sm, fontWeight: fontWeight.bold, fontSize: fontSize.md },
  labelUnderline: { marginBottom: spacing.xs, fontWeight: fontWeight.bold, fontSize: fontSize.sm, letterSpacing: 0.5 },

  boxRow: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 54,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
    paddingLeft: spacing.lg,
    paddingRight: spacing.xs,
    gap: spacing.smPlus,
  },
  boxFocused: { borderColor: colors.brand },
  input: {
    flex: 1,
    minHeight: sizes.control,
    fontFamily: fonts.bodySemiBold,
    fontSize: fontSize.lg,
    color: colors.ink,
    paddingVertical: 0,
  },
  prefix: { fontWeight: fontWeight.bold, fontSize: fontSize.lg },

  lineRow: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: colors.ivoryLine,
    paddingBottom: spacing.xs,
    gap: spacing.smPlus,
  },
  // One point less padding offsets the thicker focus line so the field doesn't shift.
  lineFocused: { borderBottomWidth: 2, borderBottomColor: colors.brand, paddingBottom: spacing.xs - 1 },
  inputUnderline: {
    flex: 1,
    minHeight: sizes.touch,
    fontFamily: fonts.bodyBold,
    fontSize: fontSize.xxl,
    color: colors.ink,
    paddingVertical: 0,
  },
  prefixUnderline: { fontWeight: fontWeight.bold, fontSize: fontSize.xl },
  right: { paddingHorizontal: spacing.xxs },
});
