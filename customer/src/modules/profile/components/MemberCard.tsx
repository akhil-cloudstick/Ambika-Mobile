import React from "react";
import { StyleSheet, View } from "react-native";

import { BrandMark } from "@/common/components/ui/BrandMark";
import { CustomerAvatar } from "@/common/components/ui/CustomerAvatar";
import { GoldSurface } from "@/common/components/ui/GoldSurface";
import { ThemedText } from "@/common/components/ui/ThemedText";

import { colors, fonts, fontSize, fontWeight, radius, spacing } from "@/common/theme/tokens";
import { monthYear } from "@/common/utils/loanDisplay";

import type { Customer } from "@/common/types/customer-types";

const PHOTO_SIZE = 56;

type MemberCardProps = { profile: Customer };

export function MemberCard({ profile }: MemberCardProps) {
  return (
    <GoldSurface style={styles.surface}>
      <View style={[styles.ring, styles.ringInner]} />
      <View style={[styles.ring, styles.ringOuter]} />
      <View style={styles.cardTop}>
        <BrandMark size={40} ring={colors.onSurface50} />
        <ThemedText style={styles.member} color={colors.onSurface90}>
          MEMBER
        </ThemedText>
      </View>
      <View style={styles.who}>
        <View style={styles.photo}>
          <CustomerAvatar name={profile.name} photoUrl={profile.photoUrl} size={PHOTO_SIZE} />
        </View>
        <View style={styles.flex}>
          <ThemedText style={styles.memberName} color={colors.onSurface} numberOfLines={1}>
            {profile.name}
          </ThemedText>
          <ThemedText style={styles.memberPhone} color={colors.onSurface85}>
            +91 {profile.phone}
          </ThemedText>
        </View>
      </View>
      <View style={styles.cardFoot}>
        <View>
          <ThemedText style={styles.footLbl} color={colors.onSurface75}>
            Customer code
          </ThemedText>
          <ThemedText style={styles.footVal} color={colors.onSurface}>
            {profile.code || "—"}
          </ThemedText>
        </View>
        {profile.createdAt ? (
          <View style={styles.footEnd}>
            <ThemedText style={styles.footLbl} color={colors.onSurface75}>
              Since
            </ThemedText>
            <ThemedText style={styles.footVal} color={colors.onSurface}>
              {monthYear(profile.createdAt)}
            </ThemedText>
          </View>
        ) : null}
      </View>
    </GoldSurface>
  );
}

const styles = StyleSheet.create({
  surface: { marginBottom: spacing.mdPlus, overflow: "hidden" },
  ring: { position: "absolute", borderRadius: radius.pill, borderWidth: 1, borderColor: colors.onSurfaceRing },
  ringInner: { width: 180, height: 180, right: -50, top: -50 },
  ringOuter: { width: 260, height: 260, right: -90, top: -90, opacity: 0.6 },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  member: { fontFamily: fonts.serif, fontSize: fontSize.xs, letterSpacing: 2.4 },
  flex: { flex: 1 },
  who: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginTop: spacing.xl },
  // A thin light ring keeps the photo (or initials) readable on the gold surface.
  photo: { borderRadius: radius.pill, borderWidth: 2, borderColor: colors.onSurface80 },
  memberName: { fontSize: fontSize.x3, fontWeight: fontWeight.heavy },
  memberPhone: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, marginTop: spacing.hairline },
  cardFoot: { flexDirection: "row", justifyContent: "space-between", marginTop: spacing.lgPlus },
  footEnd: { alignItems: "flex-end" },
  footLbl: { fontSize: fontSize.sm, fontWeight: fontWeight.bold },
  footVal: { fontSize: fontSize.sm, fontWeight: fontWeight.heavy, marginTop: spacing.hairline },
});
