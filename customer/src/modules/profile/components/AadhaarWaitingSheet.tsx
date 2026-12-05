import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { BottomSheetModal } from "@/common/components/ui/BottomSheetModal";
import { GoldButton } from "@/common/components/ui/GoldButton";
import { ThemedText } from "@/common/components/ui/ThemedText";

import { colors, spacing } from "@/common/theme/tokens";

type AadhaarWaitingSheetProps = { visible: boolean; onCancel: () => void };

export function AadhaarWaitingSheet({ visible, onCancel }: AadhaarWaitingSheetProps) {
  return (
    <BottomSheetModal visible={visible} onClose={onCancel} maxHeightPct={50}>
      <View style={styles.waiting}>
        <ActivityIndicator color={colors.brandDeep} size="large" />
        <ThemedText variant="h2" style={styles.title}>
          Verifying Aadhaar
        </ThemedText>
        <ThemedText variant="small" color={colors.muted} style={styles.message}>
          Finish the DigiLocker steps in the browser. Keep this screen open — it updates on its own.
        </ThemedText>
      </View>
      <GoldButton title="Cancel" variant="outline" onPress={onCancel} />
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  waiting: { alignItems: "center", paddingVertical: spacing.sm, marginBottom: spacing.xl },
  title: { marginTop: spacing.lg, textAlign: "center" },
  message: { marginTop: spacing.sm, textAlign: "center", lineHeight: 18 },
});
