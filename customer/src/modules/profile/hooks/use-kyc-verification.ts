import { useRef, useState } from "react";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { showAlert } from "@/common/components/ui/AppAlert";
import { QUERY_KEYS } from "@/common/config/queryKeys";
import { useAuth } from "@/common/providers/AuthProvider";
import { messageFrom } from "@/common/services/httpClient";
import * as profileApi from "@/common/services/profileService";

import type { Customer } from "@/common/types/customer-types";
import type { KycKind, KycOutcome } from "@/modules/profile/types/kyc-types";

// --- Constants ---
const AADHAAR_POLL_ATTEMPTS = 10;
const AADHAAR_POLL_INTERVAL_MS = 3000;

// --- Helpers ---
function outcomeForStatus(status: string, kind: KycKind): KycOutcome {
  switch (status) {
    case "Verified":
      return { text: `${kind} verified`, tone: "green" };
    case "Name Mismatch":
      return { text: "Name doesn't match your loan record — contact your branch", tone: "red" };
    default:
      return { text: `${kind} verification failed — please try again`, tone: "red" };
  }
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// --- Hooks ---
function useApplyVerifiedProfile() {
  const queryClient = useQueryClient();
  const { refreshProfile } = useAuth();

  return (customer: Customer) => {
    queryClient.setQueryData(QUERY_KEYS.profile, customer);
    refreshProfile().catch(() => {});
    queryClient.invalidateQueries({ queryKey: QUERY_KEYS.profile });
  };
}

// Live Setu PAN check against the on-file PAN (backend/internal/customer/service.go's VerifyPAN).
export function usePanVerification() {
  const applyVerifiedProfile = useApplyVerifiedProfile();
  const [outcome, setOutcome] = useState<KycOutcome>(null);
  const mutation = useMutation({
    mutationFn: () => profileApi.verifyPAN(),
    onSuccess: (res) => applyVerifiedProfile(res.customer),
  });

  function verify() {
    setOutcome(null);
    mutation.mutate(undefined, {
      onSuccess: (res) => setOutcome(outcomeForStatus(res.customer.panStatus, "PAN")),
      onError: (err) => showAlert("Could not verify PAN", messageFrom(err, "Please try again later.")),
    });
  }

  return { verify, isVerifying: mutation.isPending, outcome };
}

// DigiLocker Aadhaar flow (backend/internal/customer/customer_mobile_handler.go).
export function useAadhaarVerification() {
  const applyVerifiedProfile = useApplyVerifiedProfile();
  const [isPolling, setIsPolling] = useState(false);
  const [outcome, setOutcome] = useState<KycOutcome>(null);
  const pollCancelled = useRef(false);

  async function start() {
    setOutcome(null);
    try {
      const redirectUrl = Linking.createURL("aadhaar-callback");
      const session = await profileApi.startAadhaarVerify(redirectUrl);
      pollCancelled.current = false;
      setIsPolling(true);

      // The server poll is the real verification, whatever the browser session returns.
      await WebBrowser.openAuthSessionAsync(session.url, redirectUrl);

      for (let attempt = 0; attempt < AADHAAR_POLL_ATTEMPTS && !pollCancelled.current; attempt++) {
        await wait(AADHAAR_POLL_INTERVAL_MS);
        if (pollCancelled.current) break;
        const res = await profileApi.checkAadhaarVerify();
        if (res.status === "authenticated" && res.customer) {
          applyVerifiedProfile(res.customer);
          setOutcome(outcomeForStatus(res.customer.aadhaarStatus, "Aadhaar"));
          setIsPolling(false);
          return;
        }
      }
      if (!pollCancelled.current) {
        setOutcome({ text: "Verification timed out — please try again.", tone: "red" });
      }
      setIsPolling(false);
    } catch (err) {
      setIsPolling(false);
      showAlert("Could not verify Aadhaar", messageFrom(err, "Please try again later."));
    }
  }

  function cancel() {
    pollCancelled.current = true;
    setIsPolling(false);
  }

  return { start, cancel, isPolling, outcome };
}
