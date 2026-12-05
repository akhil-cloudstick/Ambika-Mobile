import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";
import * as SecureStore from "expo-secure-store";

import { fetchMyBranding, fetchPublicBranding, resolveLogoUrl } from "@/common/services/brandingService";
import { getBusinessCode } from "@/common/services/businessCode";
import { getToken } from "@/common/services/tokenStorage";
import { BRAND } from "@/common/config/brand";
import { colors, typeScale } from "@/common/theme/tokens";

// Cached so a cold start (and a login screen with no lender code) paints the last-known logo, not the bundled mark.
const LOGO_URL_CACHE_KEY = "cloudhousecustomer_logo_url";
const NAME_CACHE_KEY = "cloudhousecustomer_business_name";
// How often branding is re-checked while the app is in the foreground.
const BRANDING_REFRESH_MS = 60_000;

// The lender's logo and name (set by the super admin); colours stay the fixed Ambika palette.
type ThemeState = {
  colors: typeof colors;
  typeScale: typeof typeScale;
  // Resolved, absolute logo URL, or null to use the bundled mark.
  logoUrl: string | null;
  // The lender's display name, or the bundled name until one is known.
  businessName: string;
  // Called after sign-in, since the lender may only become known then.
  refreshBranding: () => void;
};

async function readCache(key: string): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

async function writeCache(key: string, value: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(key, value);
  } catch {
    // Best-effort: the logo still shows for this session.
  }
}

const ThemeContext = createContext<ThemeState>({
  colors,
  typeScale,
  logoUrl: null,
  businessName: BRAND.legalName,
  refreshBranding: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [businessName, setBusinessName] = useState<string>(BRAND.legalName);
  // Guards against an older in-flight fetch overwriting a newer one.
  const requestId = useRef(0);

  const fetchBranding = useCallback(async () => {
    const myRequest = ++requestId.current;
    const [cachedLogo, cachedName] = await Promise.all([readCache(LOGO_URL_CACHE_KEY), readCache(NAME_CACHE_KEY)]);
    if (myRequest !== requestId.current) return;
    if (cachedLogo !== null) setLogoUrl(resolveLogoUrl(cachedLogo));
    if (cachedName) setBusinessName(cachedName);

    try {
      const [token, code] = await Promise.all([getToken(), getBusinessCode()]);
      let branding;
      if (token) {
        // A stored token can be expired; the public endpoint answers for the same lender without a session.
        try {
          branding = await fetchMyBranding();
        } catch (err) {
          if (!code) throw err;
          branding = await fetchPublicBranding(code);
        }
      } else if (code) {
        branding = await fetchPublicBranding(code);
      } else {
        // Signed out with no lender code: keep the cached logo from the last session.
        return;
      }
      if (myRequest !== requestId.current) return;
      setLogoUrl(resolveLogoUrl(branding.logoUrl));
      setBusinessName(branding.name || BRAND.legalName);
      await Promise.all([writeCache(LOGO_URL_CACHE_KEY, branding.logoUrl || ""), writeCache(NAME_CACHE_KEY, branding.name || "")]);
    } catch (err) {
      // Offline/unreachable: the cached (or bundled) logo stays in place.
      if (__DEV__) console.warn("[branding] fetch failed", err);
    }
  }, []);

  const value = useMemo(
    () => ({ colors, typeScale, logoUrl, businessName, refreshBranding: fetchBranding }),
    [logoUrl, businessName, fetchBranding]
  );

  useEffect(() => {
    fetchBranding();
  }, [fetchBranding]);

  // The super admin can change the logo any time: re-fetch on foreground and periodically while open.
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null;
    const start = () => {
      if (!timer) timer = setInterval(fetchBranding, BRANDING_REFRESH_MS);
    };
    const stop = () => {
      if (timer) clearInterval(timer);
      timer = null;
    };
    if (AppState.currentState === "active") start();
    const sub = AppState.addEventListener("change", (status) => {
      if (status === "active") {
        fetchBranding();
        start();
      } else {
        stop();
      }
    });
    return () => {
      stop();
      sub.remove();
    };
  }, [fetchBranding]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
