import React, { useState } from "react";
import { View, StyleSheet } from "react-native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

import { showAlert } from "@/common/components/ui/AppAlert";
import { Card } from "@/common/components/ui/Card";
import { Dropdown } from "@/common/components/ui/Dropdown";
import { GoldButton } from "@/common/components/ui/GoldButton";
import { Icon } from "@/common/components/ui/Icon";
import { ThemedText } from "@/common/components/ui/ThemedText";

import { messageFrom } from "@/common/services/httpClient";
import { colors, fontSize, fontWeight, radius, spacing } from "@/common/theme/tokens";
import { STATE_META, isOpenLoan, loanState, shortDate } from "@/common/utils/loanDisplay";
import * as documentsApi from "@/modules/documents/services/documentService";

import type { DropdownOption } from "@/common/components/ui/Dropdown";
import type { Loan } from "@/common/types/loan-types";

type Props = {
  loans: Loan[];
  isLoading: boolean;
};

function toOption(l: Loan): DropdownOption<number> {
  const isOpen = isOpenLoan(l);
  return {
    value: l.id,
    title: l.loanNumber,
    subtitle: isOpen ? `Opened ${shortDate(l.openedDate)}` : `Closed · opened ${shortDate(l.openedDate)}`,
    dot: STATE_META[loanState(l)].dot,
    group: isOpen ? "Active loans" : "Closed",
  };
}

function fetchStatement(loan: Loan) {
  return documentsApi.downloadStatement(loan.id, loan.loanNumber);
}

export function StatementCard({ loans, isLoading }: Props) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [busy, setBusy] = useState<"download" | "share" | null>(null);

  const options = loans.map(toOption);
  const selected = loans.find((l) => l.id === selectedId) ?? loans[0] ?? null;

  async function handleDownload() {
    if (!selected) return;
    setBusy("download");
    try {
      const file = await fetchStatement(selected);
      try {
        await Print.printAsync({ uri: file.uri });
      } catch {
        if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(file.uri);
      }
    } catch (err) {
      showAlert("Could not download statement", messageFrom(err, "Please try again later."));
    } finally {
      setBusy(null);
    }
  }

  async function handleShare() {
    if (!selected) return;
    setBusy("share");
    try {
      const file = await fetchStatement(selected);
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, { mimeType: "application/pdf", dialogTitle: `Statement ${selected.loanNumber}` });
      } else {
        showAlert("Sharing unavailable", "Your device can't share files right now.");
      }
    } catch (err) {
      showAlert("Could not share statement", messageFrom(err, "Please try again later."));
    } finally {
      setBusy(null);
    }
  }

  return (
    <Card style={styles.card}>
      <View style={styles.head}>
        <View style={styles.fileIcon}>
          <Icon name="doc" size={20} color={colors.brandDeep} />
        </View>
        <View style={styles.headText}>
          <ThemedText style={styles.title}>Loan statement</ThemedText>
          <ThemedText variant="small" color={colors.muted}>
            Every transaction on one loan, as a PDF
          </ThemedText>
        </View>
      </View>
      <Dropdown
        label="Statement for"
        options={options}
        value={selected?.id ?? null}
        onChange={setSelectedId}
        loading={isLoading}
        placeholder={isLoading ? "Loading your loans…" : "No loans yet"}
        style={styles.dropdown}
      />
      <View style={styles.buttons}>
        <GoldButton title="Download" icon="download" onPress={handleDownload} loading={busy === "download"} disabled={!selected || !!busy} style={styles.button} />
        <GoldButton title="Share" icon="share" variant="outline" onPress={handleShare} loading={busy === "share"} disabled={!selected || !!busy} style={styles.button} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: spacing.lgPlus },
  head: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  fileIcon: { width: 42, height: 42, borderRadius: radius.lg, backgroundColor: colors.brandPale, alignItems: "center", justifyContent: "center" },
  headText: { flex: 1 },
  title: { fontSize: fontSize.body, fontWeight: fontWeight.heavy },
  dropdown: { marginTop: spacing.lg, marginBottom: spacing.mdPlus },
  buttons: { flexDirection: "row", gap: spacing.sm },
  button: { flex: 1 },
});
