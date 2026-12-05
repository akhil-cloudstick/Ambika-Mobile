import React, { useSyncExternalStore } from "react";
import { ActivityIndicator, RefreshControl, StyleSheet } from "react-native";

import { EmptyState } from "@/common/components/ui/EmptyState";
import { ErrorState } from "@/common/components/ui/ErrorState";
import { GoldButton } from "@/common/components/ui/GoldButton";

import { Page } from "@/common/components/layout/Page";

import { AadhaarWaitingSheet } from "@/modules/profile/components/AadhaarWaitingSheet";
import { KycCard } from "@/modules/profile/components/KycCard";
import { MemberCard } from "@/modules/profile/components/MemberCard";
import { ProfileDetailsCard } from "@/modules/profile/components/ProfileDetailsCard";
import { SecuritySettingsCard } from "@/modules/profile/components/SecuritySettingsCard";

import { usePullToRefresh } from "@/common/hooks/use-pull-to-refresh";
import { useFingerprintSignIn } from "@/modules/profile/hooks/use-fingerprint-sign-in";
import { useAadhaarVerification, usePanVerification } from "@/modules/profile/hooks/use-kyc-verification";
import { useProfile } from "@/modules/profile/hooks/use-profile";
import { useAuth } from "@/common/providers/AuthProvider";
import { messageFrom } from "@/common/services/httpClient";
import { colors, spacing } from "@/common/theme/tokens";
import { getAppUpdate, isStoreBuild, openUpdateSheet, subscribeAppUpdate } from "@/common/utils/app-update";

type ProfileContentProps = { onLogout: () => void };

// Member card, KYC (PAN / Aadhaar verify), personal details and nominee, then fingerprint sign-in and Log out.
export function ProfileContent({ onLogout }: ProfileContentProps) {
  const { customer } = useAuth();
  // In-app update (GitHub-published builds) — see src/common/utils/app-update.ts.
  const update = useSyncExternalStore(subscribeAppUpdate, getAppUpdate);
  const { data, error, isPending, isError, isRefetching, refetch } = useProfile();
  const { isRefreshing, handleRefresh } = usePullToRefresh(refetch);
  const panVerification = usePanVerification();
  const aadhaarVerification = useAadhaarVerification();
  const fingerprint = useFingerprintSignIn();

  const profile = data ?? customer;

  if (isPending && !profile) {
    return (
      <Page>
        <ActivityIndicator color={colors.brand} style={styles.loader} />
      </Page>
    );
  }

  if (!profile) {
    return (
      <Page>
        {isError ? (
          <ErrorState
            title="Couldn't load your profile"
            message={messageFrom(error, "Could not load your profile.")}
            onRetry={() => refetch()}
            isRetrying={isRefetching}
          />
        ) : (
          <EmptyState title="Profile not found." icon="user" />
        )}
        <GoldButton title="Log out" variant="danger" onPress={onLogout} />
      </Page>
    );
  }

  return (
    <>
      <Page
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={colors.brand} />
        }
      >
        <MemberCard profile={profile} />
        <KycCard
          profile={profile}
          panOutcome={panVerification.outcome}
          aadhaarOutcome={aadhaarVerification.outcome}
          isPanVerifying={panVerification.isVerifying}
          isAadhaarPolling={aadhaarVerification.isPolling}
          onVerifyPan={panVerification.verify}
          onVerifyAadhaar={aadhaarVerification.start}
        />
        <ProfileDetailsCard profile={profile} />
        <SecuritySettingsCard
          isFingerprintOn={fingerprint.isEnabled}
          isFingerprintBusy={fingerprint.isBusy}
          onToggleFingerprint={fingerprint.toggle}
          onLogout={onLogout}
        />
        {/* App Store / Play builds update through the store: no App update button there. */}
        {isStoreBuild ? null : (
          <GoldButton
            title={update.status === "install" && update.latestVersion ? `Update to v${update.latestVersion}` : `App update (v${update.currentVersion})`}
            variant="outline"
            onPress={openUpdateSheet}
          />
        )}
      </Page>

      <AadhaarWaitingSheet visible={aadhaarVerification.isPolling} onCancel={aadhaarVerification.cancel} />
    </>
  );
}

const styles = StyleSheet.create({
  loader: { marginTop: spacing.page },
});
