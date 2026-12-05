import React from "react";
import { StyleSheet, View } from "react-native";

import { GoldButton } from "@/common/components/ui/GoldButton";
import { Icon } from "@/common/components/ui/Icon";
import { ThemedText } from "@/common/components/ui/ThemedText";

import { AuthFormError } from "@/modules/auth/components/AuthFormError";
import { AuthFormFooter } from "@/modules/auth/components/AuthFormFooter";
import { PhoneField } from "@/modules/auth/components/PhoneField";

import { colors, spacing } from "@/common/theme/tokens";

type ForgotPasswordFormProps = {
  phone: string;
  onPhoneChange: (value: string) => void;
  error: string | null;
  isLoading: boolean;
  onSubmit: () => void;
};

export function ForgotPasswordForm({ phone, onPhoneChange, error, isLoading, onSubmit }: ForgotPasswordFormProps) {
  return (
    <>
      <PhoneField value={phone} onChangeText={onPhoneChange} />
      <View style={styles.whatsapp}>
        <Icon name="message" size={18} color={colors.green} />
        <ThemedText variant="small" color={colors.muted} style={styles.whatsappText}>
          The code arrives on WhatsApp within a minute.
        </ThemedText>
      </View>
      <AuthFormError message={error} />
      <AuthFormFooter>
        <GoldButton
          title="Send code"
          variant="dark"
          icon="arrowRight"
          iconRight
          onPress={onSubmit}
          loading={isLoading}
          disabled={!phone.trim()}
          style={styles.submit}
        />
      </AuthFormFooter>
    </>
  );
}

const styles = StyleSheet.create({
  whatsapp: { flexDirection: "row", alignItems: "center", gap: spacing.smPlus, paddingHorizontal: spacing.xs, marginTop: -spacing.sm },
  whatsappText: { flex: 1 },
  submit: { flex: 1 },
});
