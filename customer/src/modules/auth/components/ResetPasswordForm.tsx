import React from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { GoldButton } from "@/common/components/ui/GoldButton";
import { OtpInput } from "@/common/components/ui/OtpInput";
import { StatusChip } from "@/common/components/ui/StatusChip";
import { ThemedText } from "@/common/components/ui/ThemedText";

import { AuthFormError } from "@/modules/auth/components/AuthFormError";
import { AuthFormFooter } from "@/modules/auth/components/AuthFormFooter";
import { PasswordField } from "@/modules/auth/components/PasswordField";

import { colors, fontSize, fontWeight, spacing } from "@/common/theme/tokens";

type ResetPasswordFormProps = {
  code: string;
  onCodeChange: (value: string) => void;
  newPassword: string;
  onNewPasswordChange: (value: string) => void;
  confirmPassword: string;
  onConfirmPasswordChange: (value: string) => void;
  isPasswordVisible: boolean;
  onTogglePasswordVisible: () => void;
  isPasswordConfirmed: boolean;
  error: string | null;
  isLoading: boolean;
  onResendCode: () => void;
  onChangeNumber: () => void;
  onSubmit: () => void;
};

export function ResetPasswordForm({
  code,
  onCodeChange,
  newPassword,
  onNewPasswordChange,
  confirmPassword,
  onConfirmPasswordChange,
  isPasswordVisible,
  onTogglePasswordVisible,
  isPasswordConfirmed,
  error,
  isLoading,
  onResendCode,
  onChangeNumber,
  onSubmit,
}: ResetPasswordFormProps) {
  return (
    <>
      <OtpInput value={code} onChange={onCodeChange} />
      <View style={styles.resendRow}>
        <Pressable onPress={onResendCode} disabled={isLoading} hitSlop={8} accessibilityRole="button">
          <ThemedText style={styles.linkText} color={colors.brandDeep}>
            Resend code
          </ThemedText>
        </Pressable>
        <Pressable onPress={onChangeNumber} hitSlop={8} accessibilityRole="button">
          <ThemedText style={styles.linkText} color={colors.muted}>
            Change number
          </ThemedText>
        </Pressable>
      </View>
      <PasswordField
        label="New password"
        textContentType="newPassword"
        value={newPassword}
        onChangeText={onNewPasswordChange}
        isVisible={isPasswordVisible}
        onToggleVisible={onTogglePasswordVisible}
      />
      <PasswordField label="Confirm password" value={confirmPassword} onChangeText={onConfirmPasswordChange} isVisible={isPasswordVisible} />
      {isPasswordConfirmed ? <StatusChip label="Passwords match" tone="green" icon="check" style={styles.matchChip} /> : null}
      <AuthFormError message={error} />
      <AuthFormFooter>
        <GoldButton
          title="Set password & sign in"
          variant="dark"
          icon="arrowRight"
          iconRight
          onPress={onSubmit}
          loading={isLoading}
          disabled={code.trim().length !== 6 || !newPassword || !confirmPassword}
          style={styles.submit}
        />
      </AuthFormFooter>
    </>
  );
}

const styles = StyleSheet.create({
  resendRow: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: spacing.xs, marginBottom: spacing.xxxl },
  linkText: { fontSize: fontSize.md, fontWeight: fontWeight.bold },
  matchChip: { marginBottom: spacing.md },
  submit: { flex: 1 },
});
