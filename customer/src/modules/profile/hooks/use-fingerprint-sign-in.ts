import { useEffect, useState } from "react";
import * as LocalAuthentication from "expo-local-authentication";

import { showAlert } from "@/common/components/ui/AppAlert";
import { messageFrom } from "@/common/services/httpClient";
import * as authApi from "@/common/services/authService";
import { clearDeviceToken, getDeviceToken, getOrCreateDeviceId, saveDeviceToken } from "@/common/services/deviceToken";

// On = the same device registration sign-in offers; off = forget the device token so the next launch asks for the password.
export function useFingerprintSignIn() {
  const [isEnabled, setIsEnabled] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    getDeviceToken().then((token) => setIsEnabled(!!token));
  }, []);

  async function toggle(next: boolean) {
    setIsBusy(true);
    try {
      if (next) {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const isEnrolled = hasHardware && (await LocalAuthentication.isEnrolledAsync());
        if (!isEnrolled) {
          showAlert("Fingerprint not set up", "Add a fingerprint in your phone's settings first, then try again.");
          return;
        }
        const result = await LocalAuthentication.authenticateAsync({ promptMessage: "Turn on fingerprint sign-in" });
        if (!result.success) return;
        const deviceId = await getOrCreateDeviceId();
        const { deviceToken } = await authApi.registerDevice(deviceId);
        await saveDeviceToken(deviceToken);
        setIsEnabled(true);
      } else {
        await clearDeviceToken();
        setIsEnabled(false);
      }
    } catch (err) {
      showAlert("Could not update fingerprint sign-in", messageFrom(err, "Please try again later."));
    } finally {
      setIsBusy(false);
    }
  }

  return { isEnabled, isBusy, toggle };
}
