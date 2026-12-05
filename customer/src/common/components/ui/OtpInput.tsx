import React, { useRef, useState } from "react";
import { View, TextInput, Pressable, StyleSheet, type TextInputInstance } from "react-native";

import { ThemedText } from "@/common/components/ui/ThemedText";

import { colors, fontSize, fontWeight, spacing } from "@/common/theme/tokens";

type Props = { value: string; onChange: (v: string) => void; length?: number };

// One hidden TextInput holds the code so paste, SMS autofill and backspace behave natively; the boxes only draw it.
export function OtpInput({ value, onChange, length = 6 }: Props) {
  const [isFocused, setIsFocused] = useState(false);

  const inputRef = useRef<TextInputInstance>(null);

  const digits = value.split("");

  function handlePress() {
    inputRef.current?.focus();
  }

  function handleChangeText(text: string) {
    onChange(text.replace(/[^0-9]/g, "").slice(0, length));
  }

  return (
    <Pressable onPress={handlePress} accessibilityLabel={`${length}-digit code`} style={styles.row}>
      {Array.from({ length }).map((_, i) => {
        const isActive = isFocused && i === Math.min(value.length, length - 1);
        return (
          <View key={i} style={[styles.box, (digits[i] || isActive) && styles.boxFilled, isActive && styles.boxActive]}>
            {digits[i] ? (
              <ThemedText style={styles.digit}>{digits[i]}</ThemedText>
            ) : isActive ? (
              <View style={styles.caret} />
            ) : null}
          </View>
        );
      })}
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={handleChangeText}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        maxLength={length}
        style={styles.hidden}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: spacing.sm, marginBottom: spacing.md },
  box: {
    flex: 1,
    height: 56,
    borderBottomWidth: 2,
    borderBottomColor: colors.ivoryLine,
    alignItems: "center",
    justifyContent: "flex-end",
    paddingBottom: spacing.sm,
  },
  boxFilled: { borderBottomColor: colors.ink },
  boxActive: { borderBottomColor: colors.brand },
  digit: { fontSize: fontSize.x4, fontWeight: fontWeight.heavy },
  caret: { width: 2, height: 24, backgroundColor: colors.brand },
  hidden: { position: "absolute", opacity: 0, width: 1, height: 1 },
});
