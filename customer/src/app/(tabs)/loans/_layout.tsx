import { Stack } from "expo-router";

// Loan detail lives in this tab's own Stack so the tab bar stays mounted; `anchor` keeps the list under a deep-linked [id].
export const unstable_settings = { anchor: "index" };

export default function LoansLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
