import React from "react";
import { StyleSheet, View } from "react-native";

import { spacing } from "@/common/theme/tokens";

type AuthFormFooterProps = { children: React.ReactNode };

// Pinned to the bottom of the sign-in screen by marginTop "auto".
export function AuthFormFooter({ children }: AuthFormFooterProps) {
  return <View style={styles.footer}>{children}</View>;
}

const styles = StyleSheet.create({
  footer: {
    marginTop: "auto",
    paddingTop: spacing.section,
    paddingHorizontal: spacing.xs,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
});
