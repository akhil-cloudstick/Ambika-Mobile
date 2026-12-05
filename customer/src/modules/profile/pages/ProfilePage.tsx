import React from "react";

import { ProfileContent } from "@/modules/profile/components/ProfileContent";

import { showAlert } from "@/common/components/ui/AppAlert";
import { useAuth } from "@/common/providers/AuthProvider";

// Served by the `more` tab route; Home's avatar navigates here.
export default function ProfilePage() {
  const { signOut } = useAuth();

  function handleLogout() {
    showAlert("Log out?", "You'll need to sign in with your password again next time — this also clears fingerprint sign-in on this device.", [
      { text: "Cancel", style: "cancel" },
      { text: "Log out", style: "destructive", onPress: () => signOut() },
    ]);
  }

  return <ProfileContent onLogout={handleLogout} />;
}
