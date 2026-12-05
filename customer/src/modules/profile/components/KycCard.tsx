import React from "react";
import { StyleSheet, View } from "react-native";

import { Card } from "@/common/components/ui/Card";
import { GoldButton } from "@/common/components/ui/GoldButton";
import { Icon } from "@/common/components/ui/Icon";
import { StatusChip } from "@/common/components/ui/StatusChip";
import { ThemedText } from "@/common/components/ui/ThemedText";

import { colors, fontSize, fontWeight, radius, spacing } from "@/common/theme/tokens";

import type { Customer, KYCStatusValue } from "@/common/types/customer-types";
import type { StatusTone } from "@/common/utils/statusColors";
import type { KycOutcome } from "@/modules/profile/types/kyc-types";

// --- Constants ---
const ROW_ICON_SIZE = 40;

// --- Types ---
type KycRowProps = {
  icon: string;
  title: string;
  value: string;
  status: KYCStatusValue;
  outcome: KycOutcome;
  last?: boolean;
};

type KycCardProps = {
  profile: Customer;
  panOutcome: KycOutcome;
  aadhaarOutcome: KycOutcome;
  isPanVerifying: boolean;
  isAadhaarPolling: boolean;
  onVerifyPan: () => void;
  onVerifyAadhaar: () => void;
};

// --- Helpers ---
function toneForKYC(status: KYCStatusValue | string): StatusTone {
  switch (status) {
    case "Verified":
      return "green";
    case "Pending":
      return "amber";
    default:
      return "red";
  }
}

function maskPan(pan: string): string {
  return pan.length === 10 ? `${pan.slice(0, 5)}••••${pan.slice(-1)}` : pan;
}

// --- Sub-components ---
function KycRow({ icon, title, value, status, outcome, last }: KycRowProps) {
  return (
    <>
      <View style={[styles.row, last && styles.rowLast]}>
        <View style={styles.rowIcon}>
          <Icon name={icon} size={18} color={colors.ink} />
        </View>
        <View style={styles.rowBody}>
          <ThemedText style={styles.rowTitle}>{title}</ThemedText>
          <ThemedText variant="small" color={colors.muted}>
            {value}
          </ThemedText>
        </View>
        <StatusChip label={status} tone={toneForKYC(status)} icon={status === "Verified" ? "check" : undefined} />
      </View>
      {outcome ? (
        <ThemedText variant="small" color={outcome.tone === "green" ? colors.green : colors.red} style={styles.outcome}>
          {outcome.text}
        </ThemedText>
      ) : null}
    </>
  );
}

// --- Main component ---
// Separate Verify PAN / Verify Aadhaar actions, the same Setu / DigiLocker logic staff use.
export function KycCard({
  profile,
  panOutcome,
  aadhaarOutcome,
  isPanVerifying,
  isAadhaarPolling,
  onVerifyPan,
  onVerifyAadhaar,
}: KycCardProps) {
  const isPanVerified = profile.panStatus === "Verified";
  const isAadhaarVerified = profile.aadhaarStatus === "Verified";
  const verifiedCount = (isPanVerified ? 1 : 0) + (isAadhaarVerified ? 1 : 0);
  const isFullyVerified = verifiedCount === 2;
  const canVerifyPan = !!profile.pan && !isPanVerified;
  const canVerifyAadhaar = !isAadhaarVerified;

  return (
    <Card>
      <View style={styles.cardHead}>
        <ThemedText style={styles.cardTitle}>KYC verification</ThemedText>
        <StatusChip
          label={isFullyVerified ? "Fully verified" : `${verifiedCount} of 2 verified`}
          tone={isFullyVerified ? "green" : "amber"}
          icon={isFullyVerified ? "check" : undefined}
        />
      </View>

      <KycRow
        icon="doc"
        title="PAN"
        value={profile.pan ? maskPan(profile.pan) : "Not on file"}
        status={profile.panStatus}
        outcome={panOutcome}
      />
      <KycRow
        icon="idCard"
        title="Aadhaar"
        value={profile.aadhaarLast4 ? `•••• ${profile.aadhaarLast4}` : "Not on file"}
        status={profile.aadhaarStatus}
        outcome={aadhaarOutcome}
        last
      />

      {canVerifyPan || canVerifyAadhaar ? (
        <>
          <View style={styles.verifyRow}>
            {canVerifyPan ? (
              <GoldButton title="Verify PAN" icon="shield" onPress={onVerifyPan} loading={isPanVerifying} style={styles.verifyBtn} />
            ) : null}
            {canVerifyAadhaar ? (
              <GoldButton
                title="Verify Aadhaar"
                icon="shield"
                onPress={onVerifyAadhaar}
                loading={isAadhaarPolling}
                variant={canVerifyPan ? "outline" : "primary"}
                style={styles.verifyBtn}
              />
            ) : null}
          </View>
          <ThemedText variant="small" color={colors.muted} style={styles.footnote}>
            {!profile.pan && !isPanVerified ? "Contact your branch to add a PAN. " : ""}Checked securely through DigiLocker.
          </ThemedText>
        </>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  cardHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.xxs },
  cardTitle: { fontSize: fontSize.body, fontWeight: fontWeight.heavy },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  rowLast: { borderBottomWidth: 0 },
  rowIcon: {
    width: ROW_ICON_SIZE,
    height: ROW_ICON_SIZE,
    borderRadius: radius.md,
    backgroundColor: colors.soft,
    alignItems: "center",
    justifyContent: "center",
  },
  rowBody: { flex: 1 },
  rowTitle: { fontSize: fontSize.base, fontWeight: fontWeight.heavy },
  outcome: { marginTop: -spacing.xxs, marginBottom: spacing.sm, marginLeft: ROW_ICON_SIZE + spacing.md },
  verifyRow: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm },
  verifyBtn: { flex: 1 },
  footnote: { textAlign: "center", marginTop: spacing.smPlus },
});
