import React from "react";
import { ActivityIndicator, Pressable, StyleSheet, Switch, View } from "react-native";

import { Card } from "@/common/components/ui/Card";
import { Icon } from "@/common/components/ui/Icon";
import { ThemedText } from "@/common/components/ui/ThemedText";

import { colors, fontSize, fontWeight, radius, spacing } from "@/common/theme/tokens";

type SecuritySettingsCardProps = {
  isFingerprintOn: boolean;
  isFingerprintBusy: boolean;
  onToggleFingerprint: (next: boolean) => void;
  onLogout: () => void;
};

export function SecuritySettingsCard({ isFingerprintOn, isFingerprintBusy, onToggleFingerprint, onLogout }: SecuritySettingsCardProps) {
  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <View style={[styles.rowIcon, styles.fingerprintIcon]}>
          <Icon name="fingerprint" size={18} color={colors.brandDeep} />
        </View>
        <View style={styles.rowBody}>
          <ThemedText style={styles.rowTitle}>Fingerprint sign-in</ThemedText>
          <ThemedText variant="small" color={colors.muted}>
            On this phone
          </ThemedText>
        </View>
        {isFingerprintBusy ? (
          <ActivityIndicator color={colors.brand} />
        ) : (
          <Switch
            value={isFingerprintOn}
            onValueChange={onToggleFingerprint}
            trackColor={{ false: colors.switchOff, true: colors.brandDeep }}
            thumbColor={colors.white}
            accessibilityLabel="Fingerprint sign-in"
          />
        )}
      </View>
      <Pressable onPress={onLogout} style={[styles.row, styles.rowLast]} accessibilityRole="button">
        <View style={[styles.rowIcon, styles.logoutIcon]}>
          <Icon name="logout" size={18} color={colors.red} />
        </View>
        <ThemedText style={[styles.rowTitle, styles.rowBody]} color={colors.red}>
          Log out
        </ThemedText>
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { paddingVertical: spacing.hairline },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  rowLast: { borderBottomWidth: 0 },
  rowIcon: { width: 40, height: 40, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  fingerprintIcon: { backgroundColor: colors.brandPale },
  logoutIcon: { backgroundColor: colors.redBg },
  rowBody: { flex: 1 },
  rowTitle: { fontSize: fontSize.base, fontWeight: fontWeight.heavy },
});
