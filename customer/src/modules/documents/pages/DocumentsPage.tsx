import React, { useMemo } from "react";
import { View, StyleSheet } from "react-native";

import { Card } from "@/common/components/ui/Card";
import { EmptyState } from "@/common/components/ui/EmptyState";
import { ErrorState } from "@/common/components/ui/ErrorState";
import { ThemedText } from "@/common/components/ui/ThemedText";

import { Page } from "@/common/components/layout/Page";

import { DocumentRow } from "@/modules/documents/components/DocumentRow";
import { StatementCard } from "@/modules/documents/components/StatementCard";

import { useAllLoans } from "@/common/hooks/use-loans";
import { useAuth } from "@/common/providers/AuthProvider";
import { messageFrom } from "@/common/services/httpClient";
import { colors, fontSize, fontWeight, spacing } from "@/common/theme/tokens";
import { isOpenLoan } from "@/common/utils/loanDisplay";
import { downloadUpload } from "@/modules/documents/services/documentService";

import type { KycDocument } from "@/modules/documents/types/document-types";

// KYC is read-only; its files come from the profile already held by AuthProvider.
export default function DocumentsPage() {
  const { customer } = useAuth();
  const { data, isLoading, error, refetch, isRefetching } = useAllLoans();

  // Open loans first, closed ones after (their statements still matter).
  const loans = useMemo(() => {
    const all = data ?? [];
    return [...all.filter(isOpenLoan), ...all.filter((l) => !isOpenLoan(l))];
  }, [data]);
  // Only the files the branch actually uploaded.
  const files: KycDocument[] = [
    { key: "identity", label: "Identity proof", icon: "idCard", url: customer?.identityProofUrl },
    { key: "address", label: "Address proof", icon: "pin", url: customer?.addressProofUrl },
    { key: "kyc", label: "KYC document", icon: "doc", url: customer?.kycDocumentUrl },
  ].filter((d) => !!d.url);

  function renderStatement() {
    if (error && !data) {
      return <ErrorState title="Couldn't load your loans" message={messageFrom(error)} onRetry={() => refetch()} isRetrying={isRefetching} />;
    }
    if (!isLoading && loans.length === 0) {
      return <EmptyState title="No statements yet" message="Your loan statements will appear here once you have a loan with us." icon="doc" />;
    }
    return <StatementCard loans={loans} isLoading={isLoading} />;
  }

  return (
    <Page>
      <View style={styles.header}>
        <ThemedText variant="h1">Documents</ThemedText>
        <ThemedText variant="small" color={colors.muted} style={styles.subtitle}>
          Statements and your files
        </ThemedText>
      </View>

      {renderStatement()}

      <View style={styles.sectionHead}>
        <ThemedText style={styles.sectionTitle}>Files</ThemedText>
      </View>
      {files.length ? (
        <>
          <Card style={styles.files}>
            {files.map((d, i) => (
              <DocumentRow
                key={d.key}
                icon={d.icon}
                label={d.label}
                download={() => downloadUpload(d.url!, `kyc-${d.key}`)}
                last={i === files.length - 1}
              />
            ))}
          </Card>
          <ThemedText variant="small" color={colors.muted} style={styles.note}>
            Collected at {customer?.branch?.name ? `your branch, ${customer.branch.name}` : "your branch"}. Visit the branch to update them.
          </ThemedText>
        </>
      ) : (
        <EmptyState title="No files uploaded" message="Files your branch uploads for you will show up here." icon="doc" />
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: spacing.xxs, marginBottom: spacing.lg },
  subtitle: { marginTop: spacing.xxs },
  sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", paddingHorizontal: spacing.xxs, marginTop: spacing.sm, marginBottom: spacing.smPlus },
  sectionTitle: { fontSize: fontSize.lg, fontWeight: fontWeight.heavy },
  files: { paddingVertical: spacing.hairline },
  note: { paddingHorizontal: spacing.xxs, marginTop: spacing.mdPlus, lineHeight: 18 },
});
