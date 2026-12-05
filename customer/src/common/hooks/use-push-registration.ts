import { useEffect } from "react";
import { Platform } from "react-native";
import * as Device from "expo-device";
import { useRouter } from "expo-router";

import { registerPushToken, unregisterPushToken } from "@/common/services/pushService";

// --- Constants ---

const CHANNEL_ID = "default";

// --- Native module ---

// expo-notifications' native code only exists in a build made after it was added (not Expo Go, not an older dev build).
// Requiring it lazily keeps the app running everywhere; push simply stays off where it's missing.
type NotificationsModule = typeof import("expo-notifications");

function loadNotifications(): NotificationsModule | null {
  try {
    return require("expo-notifications") as NotificationsModule;
  } catch {
    return null;
  }
}

const Notifications = loadNotifications();

// The in-app socket already shows live notifications, so a push that lands while the app is open stays silent.
Notifications?.setNotificationHandler({
  handleNotification: async () => ({ shouldPlaySound: false, shouldSetBadge: false, shouldShowBanner: false, shouldShowList: false }),
});

// --- State ---

let currentToken: string | null = null;

// --- Helpers ---

async function ensureToken(): Promise<string | null> {
  // Push needs a physical Android device and a build with google-services.json (not Expo Go).
  if (!Notifications || Platform.OS !== "android" || !Device.isDevice) {
    console.warn("[push] off: native module missing, not Android, or not a physical device");
    return null;
  }
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: "Loan updates",
    importance: Notifications.AndroidImportance.HIGH,
  });
  const existing = await Notifications.getPermissionsAsync();
  const granted = existing.granted || (await Notifications.requestPermissionsAsync()).granted;
  if (!granted) {
    console.warn("[push] off: notification permission denied");
    return null;
  }
  // The native FCM registration token, which the backend sends to directly.
  const { data } = await Notifications.getDevicePushTokenAsync();
  return typeof data === "string" ? data : null;
}

async function register(token: string) {
  currentToken = token;
  await registerPushToken(token);
  console.log("[push] device registered");
}

// Call before the session token is cleared on sign-out; failures are ignored (the backend also prunes dead tokens).
export async function unregisterCurrentDevice(): Promise<void> {
  if (!currentToken) return;
  const token = currentToken;
  currentToken = null;
  await unregisterPushToken(token).catch(() => {});
}

// --- Hook ---

// Registers this device for push once signed in, keeps the token fresh, and opens the related loan when a push is tapped.
export function usePushRegistration(isAuthenticated: boolean) {
  const router = useRouter();

  useEffect(() => {
    if (!isAuthenticated) return;
    if (!Notifications) {
      console.warn("[push] off: this build has no expo-notifications native module; rebuild the app");
      return;
    }
    let isActive = true;
    // Never fatal, but logged: a silent failure here leaves the backend with no token and pushes never arrive.
    ensureToken()
      .then((token) => {
        if (isActive && token) return register(token);
      })
      .catch((err) => console.warn("[push] registration failed:", err));
    const refreshSub = Notifications.addPushTokenListener((t) => {
      if (typeof t.data === "string") register(t.data).catch((err) => console.warn("[push] token refresh failed:", err));
    });
    return () => {
      isActive = false;
      refreshSub.remove();
    };
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated || !Notifications) return;
    function open(data: Record<string, unknown> | undefined) {
      if (data?.related_entity_type === "loan" && data.related_entity_id) router.push(`/(tabs)/loans/${data.related_entity_id}`);
    }
    // A tap that cold-started the app is delivered once as the last response.
    const last = Notifications.getLastNotificationResponse();
    if (last) open(last.notification.request.content.data);
    const sub = Notifications.addNotificationResponseReceivedListener((r) => open(r.notification.request.content.data));
    return () => sub.remove();
  }, [isAuthenticated, router]);
}
