import { useEffect, useState } from "react";
import { View, ActivityIndicator, AppState, StyleSheet } from "react-native";
import { Stack, useRouter, useSegments } from "expo-router";
import { Asset } from "expo-asset";
import * as LocalAuthentication from "expo-local-authentication";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";

import { Cinzel_600SemiBold, Cinzel_700Bold } from "@expo-google-fonts/cinzel";
import {
  useFonts,
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
  Manrope_800ExtraBold,
} from "@expo-google-fonts/manrope";
import { QueryClientProvider } from "@tanstack/react-query";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { AlertHost } from "@/common/components/ui/AppAlert";
import { AnimatedSplash } from "@/common/components/ui/AnimatedSplash";
import { DEFAULT_LOGO } from "@/common/components/ui/BrandLogo";
import { SheetHost } from "@/common/components/ui/SheetHost";
import { UpdateSheet } from "@/common/components/ui/UpdateSheet";
import { usePushRegistration } from "@/common/hooks/use-push-registration";
import { AuthProvider, useAuth } from "@/common/providers/AuthProvider";
import { NotificationsProvider } from "@/common/providers/NotificationsProvider";
import { ThemeProvider, useTheme } from "@/common/providers/ThemeProvider";
import * as authApi from "@/common/services/authService";
import { clearDeviceToken, getDeviceToken } from "@/common/services/deviceToken";
import { ApiError, isTokenRejected } from "@/common/services/httpClient";
import { queryClient } from "@/common/services/queryClient";
import { clearToken, getToken, saveToken } from "@/common/services/tokenStorage";
import { BRAND } from "@/common/config/brand";
import { colors } from "@/common/theme/tokens";
import { checkForUpdate } from "@/common/utils/app-update";

import type { SessionResponse } from "@/common/types/auth-types";

// --- Constants ---

const SPLASH_MEDALLION = require("../../../../assets/splash-medallion.png");

SplashScreen.preventAutoHideAsync();

// How long after the last new-version check coming back to the app checks again (src/common/utils/app-update.ts).
const UPDATE_RECHECK_MS = 30 * 60 * 1000;

// --- Helpers ---


// A newer build published by the GitHub build opens the update sheet by itself: checked at start-up and again when
// the app comes back to the front after a while. Quiet when offline.
function useNewVersionCheck() {
  useEffect(() => {
    let lastCheck = Date.now();
    checkForUpdate({ silent: true });
    const sub = AppState.addEventListener("change", (next) => {
      if (next === "active" && Date.now() - lastCheck > UPDATE_RECHECK_MS) {
        lastCheck = Date.now();
        checkForUpdate({ silent: true });
      }
    });
    return () => sub.remove();
  }, []);
}

// Cold start: device token → biometric → device-login; else stored session → refresh; else the login screen.
async function bootstrapSession(
  completeLogin: (s: SessionResponse) => Promise<void>,
  markAuthenticated: () => void,
  refreshProfile: () => Promise<void>
): Promise<void> {
  const deviceToken = await getDeviceToken();
  if (deviceToken) {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = hasHardware && (await LocalAuthentication.isEnrolledAsync());
      if (isEnrolled) {
        const result = await LocalAuthentication.authenticateAsync({
          promptMessage: `Sign in to ${BRAND.legalName}`,
          disableDeviceFallback: false,
        });
        if (result.success) {
          try {
            const session = await authApi.deviceLogin(deviceToken);
            await completeLogin(session);
            refreshProfile().catch(() => {});
            return;
          } catch (err) {
            // Only a server rejection kills the token; offline or an outage leaves it for the login screen's retry.
            if (isTokenRejected(err)) await clearDeviceToken();
            return;
          }
        }
        // Prompt cancelled/failed: the token is still fine; the login screen offers a biometric retry.
        return;
      }
    } catch {
      // A platform hiccup in hasHardwareAsync/isEnrolledAsync shouldn't discard a working credential.
    }
  }

  const sessionToken = await getToken();
  if (sessionToken) {
    try {
      const { token } = await authApi.refresh();
      await saveToken(token);
      markAuthenticated();
      // Refresh returns no customer, so this populates it; a failure just leaves `customer` null.
      await refreshProfile().catch(() => {});
      return;
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await clearToken();
      }
    }
  }
}

// --- Sub-components ---

function RootNavigation() {
  const router = useRouter();
  const segments = useSegments();
  const { isAuthenticated, isLoading, setLoading, completeLogin, markAuthenticated, refreshProfile } = useAuth();
  const { refreshBranding } = useTheme();
  const [isBootstrapped, setIsBootstrapped] = useState(false);
  const [isSplashDone, setIsSplashDone] = useState(false);

  const isBooting = isLoading || !isBootstrapped;

  usePushRegistration(isAuthenticated);
  useNewVersionCheck();

  // The lender (and so its logo) may only become known at sign-in.
  useEffect(() => {
    if (isAuthenticated) refreshBranding();
  }, [isAuthenticated, refreshBranding]);

  useEffect(() => {
    (async () => {
      await bootstrapSession(completeLogin, markAuthenticated, refreshProfile);
      setLoading(false);
      setIsBootstrapped(true);
    })();
    // Mount-only: re-running on navigation changes would re-trigger the biometric prompt.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isLoading || !isBootstrapped) return;
    const inAuthGroup = segments[0] === "(auth)";
    if (!isAuthenticated && !inAuthGroup) {
      router.replace("/(auth)/login");
    } else if (isAuthenticated && inAuthGroup) {
      router.replace("/(tabs)");
    }
  }, [isAuthenticated, isLoading, isBootstrapped, segments, router]);

  function handleSplashReady() {
    SplashScreen.hideAsync().catch(() => {});
  }

  function handleSplashDone() {
    setIsSplashDone(true);
  }

  // One root with the splash as a stable last child, so it isn't remounted when booting finishes.
  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      {/* A Stack, not <Slot/>, so (tabs) stays mounted under pushed siblings and keeps its active tab.
          Always mounted: expo-router's linking resolves the initial URL asynchronously and updates state on
          the navigator, which warns if the navigator only mounts after boot. */}
      <Stack screenOptions={{ headerShown: false }} />
      <AlertHost />
      <SheetHost />
      <UpdateSheet />
      {isBooting ? (
        <View style={[StyleSheet.absoluteFill, styles.center, styles.boot]}>
          <ActivityIndicator color={colors.brand} />
        </View>
      ) : null}
      {/* Holds over the boot (so a biometric prompt shows over it) and hides the native splash once drawn. */}
      {isSplashDone ? null : <AnimatedSplash hold={isBooting} onReady={handleSplashReady} onDone={handleSplashDone} />}
    </View>
  );
}

// --- Main component ---

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Manrope_800ExtraBold,
    Cinzel_600SemiBold,
    Cinzel_700Bold,
  });
  const [isAssetsLoaded, setIsAssetsLoaded] = useState(false);

  // Preloaded so the login logo paints in the same frame as the rest of the screen.
  useEffect(() => {
    Asset.loadAsync([DEFAULT_LOGO, SPLASH_MEDALLION])
      .catch(() => {})
      .finally(() => setIsAssetsLoaded(true));
  }, []);

  // The native splash stays up until AnimatedSplash has drawn its first frame.
  if (!fontsLoaded || !isAssetsLoaded) return null;

  return (
    <GestureHandlerRootView style={styles.flex}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <AuthProvider>
            <NotificationsProvider>
              <RootNavigation />
            </NotificationsProvider>
          </AuthProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

// --- Styles ---

const styles = StyleSheet.create({
  flex: { flex: 1 },
  root: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  boot: { backgroundColor: colors.bg },
});
