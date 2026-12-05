import React from "react";
import { View, StyleSheet, StyleProp, ViewStyle } from "react-native";

import { Card } from "@/common/components/ui/Card";
import { GoldButton } from "@/common/components/ui/GoldButton";
import { Icon } from "@/common/components/ui/Icon";
import { ThemedText } from "@/common/components/ui/ThemedText";
import { colors, fontWeight, radius, sizes, spacing } from "@/common/theme/tokens";

type Props = {
  title?: string;
  message: string;
  onRetry?: () => void;
  isRetrying?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function ErrorState({ title = "Couldn't load this", message, onRetry, isRetrying, style }: Props) {
  return (
    <Card style={[styles.card, style]}>
      <View style={styles.badge}>
        <Icon name="alert" size={22} color={colors.red} strokeWidth={1.9} />
      </View>
      <ThemedText style={styles.title}>{title}</ThemedText>
      <ThemedText variant="small" color={colors.muted} style={styles.message} accessibilityLiveRegion="polite">
        {message}
      </ThemedText>
      {onRetry ? <GoldButton title="Try again" variant="outline" onPress={onRetry} loading={isRetrying} style={styles.retry} /> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: "center", paddingVertical: spacing.xxxl, paddingHorizontal: spacing.xl },
  badge: { width: sizes.touch, height: sizes.touch, borderRadius: radius.pill, backgroundColor: colors.redBg, alignItems: "center", justifyContent: "center" },
  title: { fontWeight: fontWeight.heavy, marginTop: spacing.md, textAlign: "center" },
  message: { marginTop: spacing.xxs, textAlign: "center" },
  retry: { marginTop: spacing.lg, alignSelf: "center", minWidth: 140 },
});
