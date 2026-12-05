import React from "react";
import { StyleSheet, StyleProp, ViewStyle } from "react-native";

import { Card } from "@/common/components/ui/Card";
import { Icon } from "@/common/components/ui/Icon";
import { ThemedText } from "@/common/components/ui/ThemedText";
import { colors, fontWeight, spacing } from "@/common/theme/tokens";

type Props = {
  title?: string;
  message?: string;
  icon?: string;
  style?: StyleProp<ViewStyle>;
};

export function EmptyState({ title = "No data yet", message, icon = "doc", style }: Props) {
  return (
    <Card style={[styles.card, style]}>
      <Icon name={icon} size={28} color={colors.muted} />
      <ThemedText style={styles.title}>{title}</ThemedText>
      {message ? (
        <ThemedText variant="small" color={colors.muted} style={styles.message}>
          {message}
        </ThemedText>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: "center", paddingVertical: spacing.xxxl, paddingHorizontal: spacing.xl },
  title: { fontWeight: fontWeight.heavy, marginTop: spacing.smPlus, textAlign: "center" },
  message: { marginTop: spacing.xxs, textAlign: "center" },
});
