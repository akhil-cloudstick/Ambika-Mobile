import React from "react";
import { StyleSheet } from "react-native";

import { GoldTextInput } from "@/common/components/ui/GoldTextInput";

import { spacing } from "@/common/theme/tokens";

type PhoneFieldProps = { value: string; onChangeText: (value: string) => void };

export function PhoneField({ value, onChangeText }: PhoneFieldProps) {
  return (
    <GoldTextInput
      variant="underline"
      label="Mobile number"
      prefix="+91"
      keyboardType="phone-pad"
      autoCapitalize="none"
      textContentType="telephoneNumber"
      value={value}
      onChangeText={onChangeText}
      containerStyle={styles.field}
    />
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: spacing.xxl, paddingHorizontal: spacing.xs },
});
