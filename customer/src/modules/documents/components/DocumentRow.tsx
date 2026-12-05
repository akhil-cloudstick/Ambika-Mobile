import React, { useState } from "react";
import { View, Pressable, ActivityIndicator, StyleSheet } from "react-native";
import * as Sharing from "expo-sharing";

import { showAlert } from "@/common/components/ui/AppAlert";
import { Icon } from "@/common/components/ui/Icon";
import { ThemedText } from "@/common/components/ui/ThemedText";

import { messageFrom } from "@/common/services/httpClient";
import { colors, fontSize, fontWeight, radius, spacing } from "@/common/theme/tokens";

import type { File } from "expo-file-system";

type Props = {
  icon: string;
  label: string;
  subtitle?: string;
  /** Fetches the file to a local copy; the row then hands it to the system's open/share sheet. */
  download: () => Promise<File>;
  last?: boolean;
};

// One downloadable document (a KYC file, a loan's statement, slip or bond) in a card's list.
export function DocumentRow({ icon, label, subtitle = "Tap to open or save", download, last }: Props) {
  const [isOpening, setIsOpening] = useState(false);

  async function handleOpen() {
    setIsOpening(true);
    try {
      const file = await download();
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(file.uri, { dialogTitle: label });
      else showAlert("Sharing unavailable", "Your device can't open shared files right now.");
    } catch (err) {
      showAlert("Could not open file", messageFrom(err, "Please try again later."));
    } finally {
      setIsOpening(false);
    }
  }

  return (
    <Pressable
      onPress={handleOpen}
      disabled={isOpening}
      accessibilityRole="button"
      accessibilityLabel={`Open ${label}`}
      style={({ pressed }) => [styles.row, last && styles.rowLast, pressed && styles.pressed]}
    >
      <View style={styles.icon}>
        <Icon name={icon} size={18} color={colors.ink} />
      </View>
      <View style={styles.body}>
        <ThemedText style={styles.title}>{label}</ThemedText>
        <ThemedText variant="small" color={colors.muted}>
          {subtitle}
        </ThemedText>
      </View>
      {isOpening ? <ActivityIndicator color={colors.brand} size="small" /> : <Icon name="download" size={18} color={colors.brandDeep} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.mdPlus, borderBottomWidth: 1, borderBottomColor: colors.line },
  rowLast: { borderBottomWidth: 0 },
  pressed: { opacity: 0.7 },
  icon: { width: 40, height: 40, borderRadius: radius.md, backgroundColor: colors.soft, alignItems: "center", justifyContent: "center" },
  body: { flex: 1 },
  title: { fontSize: fontSize.base, fontWeight: fontWeight.heavy },
});
