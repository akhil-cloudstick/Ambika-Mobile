import React from "react";
import { StyleSheet, View } from "react-native";

import { BrandMark } from "@/common/components/ui/BrandMark";
import { IconButton } from "@/common/components/ui/IconButton";
import { ThemedText } from "@/common/components/ui/ThemedText";

import { colors, fonts, fontSize, fontWeight, spacing } from "@/common/theme/tokens";

import type { AuthStep } from "@/modules/auth/types/auth-step-types";

type AuthStepHeaderProps = {
  step: AuthStep;
  eyebrow: string;
  heading: string;
  sub: string;
  onBack: () => void;
};

export function AuthStepHeader({ step, eyebrow, heading, sub, onBack }: AuthStepHeaderProps) {
  return (
    <>
      <View style={styles.topRow}>
        {step === "login" ? (
          <BrandMark size={44} />
        ) : (
          <IconButton icon="chevronLeft" accessibilityLabel="Back" onPress={onBack} style={styles.backBtn} />
        )}
        {step !== "login" ? (
          <ThemedText style={styles.stepText} color={colors.brandDeep}>
            STEP {step === "forgot" ? "1" : "2"} OF 2
          </ThemedText>
        ) : null}
      </View>

      <View style={styles.intro}>
        <ThemedText style={styles.eyebrow} color={colors.brandDeep} numberOfLines={1}>
          {eyebrow}
        </ThemedText>
        <ThemedText style={styles.heading}>{heading}</ThemedText>
        <ThemedText style={styles.sub} color={colors.muted}>
          {sub}
        </ThemedText>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.xs },
  backBtn: { backgroundColor: "transparent", borderColor: colors.ivoryBorder },
  stepText: { fontFamily: fonts.serif, fontSize: fontSize.xxs, letterSpacing: 2.5 },
  intro: { marginTop: spacing.block, marginBottom: spacing.section, paddingHorizontal: spacing.xs },
  eyebrow: { fontFamily: fonts.serif, fontSize: fontSize.sm, letterSpacing: 3.6 },
  heading: {
    fontFamily: fonts.display,
    fontSize: fontSize.display,
    lineHeight: 38,
    letterSpacing: -1,
    marginTop: spacing.smPlus,
    color: colors.ink,
  },
  sub: { fontSize: fontSize.body, lineHeight: 22, marginTop: spacing.md, fontWeight: fontWeight.medium },
});
