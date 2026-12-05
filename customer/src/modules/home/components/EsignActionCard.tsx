import React, { useRef, useState } from "react";
import { View, StyleSheet, ActivityIndicator } from "react-native";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { useQueryClient } from "@tanstack/react-query";

import { showAlert } from "@/common/components/ui/AppAlert";
import { BottomSheetModal } from "@/common/components/ui/BottomSheetModal";
import { GoldButton } from "@/common/components/ui/GoldButton";
import { Icon } from "@/common/components/ui/Icon";
import { ThemedText } from "@/common/components/ui/ThemedText";

import { QUERY_KEYS } from "@/common/config/queryKeys";
import { useNotifications } from "@/common/providers/NotificationsProvider";
import { messageFrom } from "@/common/services/httpClient";
import { checkIndemnityBondEsign } from "@/modules/home/services/esignService";
import { colors, fontSize, fontWeight, radius, spacing } from "@/common/theme/tokens";

// --- Constants ---

// Setu link inside the notification body — built by backend/internal/loan/service.go's deliverEsignLink.
const URL_RE = /https?:\/\/\S+/;
const POLL_ATTEMPTS = 10;
const POLL_INTERVAL_MS = 3000;

// --- Helpers ---

// The notification names the bond language; the backend tracks each language separately, so poll that one.
const BOND_LANGS = [
  { label: "Malayalam", code: "ml", re: /malayalam/i },
  { label: "Gujarati", code: "gu", re: /gujarati/i },
  { label: "Tamil", code: "ta", re: /tamil/i },
];

function langFromBody(body: string): { label: string; code: string } {
  const hit = BOND_LANGS.find((l) => l.re.test(body));
  return hit ? { label: hit.label, code: hit.code } : { label: "English", code: "en" };
}

// --- Component ---

// Shows only the most recent pending eSign notification; renders nothing when there is none.
export function EsignActionCard() {
  const queryClient = useQueryClient();
  const { items, markRead } = useNotifications();
  const [dismissedIds, setDismissedIds] = useState<number[]>([]);
  const [isPolling, setIsPolling] = useState(false);
  const pollCancelled = useRef(false);

  const pending = items
    .filter((n) => n.type === "IndemnityBondEsignReady" && !dismissedIds.includes(n.id))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
  const url = pending?.body.match(URL_RE)?.[0];
  const lang = pending ? langFromBody(pending.body) : { label: "English", code: "en" };
  const loanId = pending?.relatedEntityType === "loan" ? pending.relatedEntityId : undefined;

  async function handleSignNow() {
    if (!pending || !url || !loanId) return;
    try {
      const redirectUrl = Linking.createURL("esign-callback");
      pollCancelled.current = false;
      setIsPolling(true);

      // Status is polled server-side whatever the browser session resolves to — same pattern as Aadhaar KYC.
      await WebBrowser.openAuthSessionAsync(url, redirectUrl);

      for (let attempt = 0; attempt < POLL_ATTEMPTS && !pollCancelled.current; attempt++) {
        await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
        if (pollCancelled.current) break;
        const res = await checkIndemnityBondEsign(loanId, lang.code);
        if (res.status === "sign_complete") {
          setIsPolling(false);
          markRead(pending.id);
          setDismissedIds((ids) => [...ids, pending.id]);
          queryClient.invalidateQueries({ queryKey: QUERY_KEYS.loans });
          showAlert("Signed", "Your pledge agreement has been signed successfully.");
          return;
        }
        if (res.status === "failed") {
          setIsPolling(false);
          showAlert("eSign failed", "Aadhaar eSign didn't complete — please try again, or ask your branch to resend it.");
          return;
        }
      }
      if (!pollCancelled.current) {
        setIsPolling(false);
        showAlert(
          "Still pending",
          "We haven't seen a completed signature yet. If you finished signing, check back shortly — otherwise try again."
        );
      }
    } catch (err) {
      setIsPolling(false);
      showAlert("Could not open eSign", messageFrom(err, "Please try again later."));
    }
  }

  function handleCancelPoll() {
    pollCancelled.current = true;
    setIsPolling(false);
  }

  if (!pending) return null;

  return (
    <>
      <View style={styles.banner}>
        <View style={styles.icon}>
          <Icon name="pen" size={18} color={colors.brandDeep} />
        </View>
        <View style={{ flex: 1 }}>
          <ThemedText style={styles.title} color={colors.brandInk}>
            Pledge bond ready to sign
          </ThemedText>
          <ThemedText variant="small" color={colors.brandInk} style={styles.subtitle}>
            {lang.label} version · Aadhaar eSign
          </ThemedText>
        </View>
        <GoldButton title="Sign" variant="dark" size="sm" onPress={handleSignNow} disabled={!url} style={styles.btn} />
      </View>

      <BottomSheetModal visible={isPolling} onClose={handleCancelPoll} maxHeightPct={45}>
        <View style={styles.waiting}>
          <ActivityIndicator color={colors.brandDeep} size="large" />
          <ThemedText variant="h2" style={styles.waitingTitle}>
            Checking your signature
          </ThemedText>
          <ThemedText variant="small" color={colors.muted} style={styles.waitingText}>
            Finish signing in the browser. This updates on its own once Aadhaar eSign is complete.
          </ThemedText>
        </View>
        <GoldButton title="Cancel" variant="outline" onPress={handleCancelPoll} />
      </BottomSheetModal>
    </>
  );
}

// --- Styles ---

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.card,
    backgroundColor: colors.brandPale,
    marginBottom: spacing.md,
  },
  icon: { width: 44, height: 44, borderRadius: radius.pill, backgroundColor: colors.card, alignItems: "center", justifyContent: "center" },
  title: { fontSize: fontSize.base, fontWeight: fontWeight.heavy },
  subtitle: { opacity: 0.85, marginTop: spacing.hairline },
  btn: { alignSelf: "center" },
  waiting: { alignItems: "center", paddingVertical: spacing.sm, marginBottom: spacing.xl },
  waitingTitle: { marginTop: spacing.lg, textAlign: "center" },
  waitingText: { marginTop: spacing.sm, textAlign: "center", lineHeight: 18 },
});
