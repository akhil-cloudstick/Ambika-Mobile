import React from "react";
import { StyleSheet } from "react-native";

import { Card } from "@/common/components/ui/Card";
import { InfoRow } from "@/common/components/ui/InfoRow";

import { colors, spacing } from "@/common/theme/tokens";

import type { Customer } from "@/common/types/customer-types";

type ProfileDetailsCardProps = { profile: Customer };

export function ProfileDetailsCard({ profile }: ProfileDetailsCardProps) {
  const nominee = profile.nomineeName ? [profile.nomineeName, profile.nomineeRelation].filter(Boolean).join(" · ") : "Not added";

  return (
    <Card style={styles.card}>
      {profile.address ? <InfoRow label="Address" value={profile.address} /> : null}
      {profile.branch?.name ? <InfoRow label="Branch" value={profile.branch.name} /> : null}
      <InfoRow
        label="Nominee"
        value={nominee}
        valueColor={profile.nomineeName ? undefined : colors.muted}
        last={!profile.nomineePhone}
      />
      {profile.nomineePhone ? <InfoRow label="Nominee phone" value={profile.nomineePhone} last /> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { paddingVertical: spacing.hairline },
});
