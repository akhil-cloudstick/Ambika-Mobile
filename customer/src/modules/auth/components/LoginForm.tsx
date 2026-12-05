import React from "react";
import { Pressable, StyleSheet } from "react-native";

import { GoldButton } from "@/common/components/ui/GoldButton";
import { Icon } from "@/common/components/ui/Icon";
import { ThemedText } from "@/common/components/ui/ThemedText";

import { AuthFormError } from "@/modules/auth/components/AuthFormError";
import { AuthFormFooter } from "@/modules/auth/components/AuthFormFooter";
import { PasswordField } from "@/modules/auth/components/PasswordField";
import { PhoneField } from "@/modules/auth/components/PhoneField";

import { colors, fontSize, fontWeight, radius, spacing } from "@/common/theme/tokens";

type LoginFormProps = {
  phone: string;
  onPhoneChange: (value: string) => void;
  password: string;
  onPasswordChange: (value: string) => void;
  isPasswordVisible: boolean;
  onTogglePasswordVisible: () => void;
  error: string | null;
  isLoading: boolean;
  hasDeviceToken: boolean;
  isBiometricLoading: boolean;
  onSubmit: () => void;
  onBiometricLogin: () => void;
  onForgotPassword: () => void;
};

export function LoginForm({
  phone,
  onPhoneChange,
  password,
  onPasswordChange,
  isPasswordVisible,
  onTogglePasswordVisible,
  error,
  isLoading,
  hasDeviceToken,
  isBiometricLoading,
  onSubmit,
  onBiometricLogin,
  onForgotPassword,
}: LoginFormProps) {
  return (
    <>
      <PhoneField value={phone} onChangeText={onPhoneChange} />
      <PasswordField
        label="Password"
        textContentType="password"
        value={password}
        onChangeText={onPasswordChange}
        onSubmitEditing={onSubmit}
        isVisible={isPasswordVisible}
        onToggleVisible={onTogglePasswordVisible}
      />
      <Pressable onPress={onForgotPassword} style={styles.link} hitSlop={8} accessibilityRole="link">
        <ThemedText style={styles.linkText} color={colors.brandDeep}>
          Forgot password?
        </ThemedText>
      </Pressable>
      <ThemedText variant="small" color={colors.muted} style={styles.hint}>
        New customer? Your password was sent to your phone on WhatsApp when you registered.
      </ThemedText>
      <AuthFormError message={error} />
      <AuthFormFooter>
        <GoldButton
          title="Sign in"
          variant="dark"
          icon="arrowRight"
          iconRight
          onPress={onSubmit}
          loading={isLoading}
          disabled={!phone.trim() || !password}
          style={styles.submit}
        />
        {hasDeviceToken ? (
          <Pressable
            onPress={onBiometricLogin}
            disabled={isBiometricLoading}
            accessibilityRole="button"
            accessibilityLabel="Sign in with fingerprint"
            style={({ pressed }) => [styles.fingerprint, (pressed || isBiometricLoading) && styles.fingerprintPressed]}
          >
            <Icon name="fingerprint" size={26} color={colors.brandDeep} strokeWidth={1.5} />
          </Pressable>
        ) : null}
      </AuthFormFooter>
    </>
  );
}

const styles = StyleSheet.create({
  link: { alignSelf: "flex-start", paddingHorizontal: spacing.xs, paddingVertical: spacing.xxs, marginTop: -spacing.sm },
  linkText: { fontSize: fontSize.md, fontWeight: fontWeight.bold },
  hint: { paddingHorizontal: spacing.xs, marginTop: spacing.lg, lineHeight: 18 },
  submit: { flex: 1 },
  fingerprint: {
    width: 54,
    height: 54,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.ivoryBorder,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
  },
  fingerprintPressed: { opacity: 0.7 },
});
