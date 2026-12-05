import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

import { unregisterCurrentDevice } from "@/common/hooks/use-push-registration";
import { clearDeviceToken } from "@/common/services/deviceToken";
import { setUnauthorizedHandler } from "@/common/services/httpClient";
import * as profileApi from "@/common/services/profileService";
import { queryClient } from "@/common/services/queryClient";
import { clearToken, saveToken } from "@/common/services/tokenStorage";

import type { SessionResponse } from "@/common/types/auth-types";
import type { Customer } from "@/common/types/customer-types";

type AuthState = {
  customer: Customer | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setLoading: (v: boolean) => void;
  // After any sign-in path (password, reset or device-login): persists the token and stores the customer.
  completeLogin: (session: SessionResponse) => Promise<void>;
  // Cold-start session refresh; callers also call refreshProfile() since that path has no customer.
  markAuthenticated: () => void;
  // Re-fetches GET /customer/profile (also after a PAN/Aadhaar verification, to reflect KYC status).
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
  sessionExpired: boolean;
};

type AuthProviderProps = { children: React.ReactNode };

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: AuthProviderProps) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);

  const isAuthenticatedRef = useRef(isAuthenticated);
  isAuthenticatedRef.current = isAuthenticated;

  // Keeps the device token so fingerprint sign-in still works after a session expires.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearToken().catch(() => {});
      if (isAuthenticatedRef.current) setSessionExpired(true);
      queryClient.clear();
      setCustomer(null);
      setIsAuthenticated(false);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  const completeLogin = useCallback(async (session: SessionResponse) => {
    await saveToken(session.token);
    setCustomer(session.customer);
    setSessionExpired(false);
    setIsAuthenticated(true);
  }, []);

  const markAuthenticated = useCallback(() => {
    setIsAuthenticated(true);
  }, []);

  const refreshProfile = useCallback(async () => {
    const profile = await profileApi.getProfile();
    setCustomer(profile);
  }, []);

  const signOut = useCallback(async () => {
    await unregisterCurrentDevice();
    await clearToken();
    await clearDeviceToken();
    queryClient.clear();
    setCustomer(null);
    setIsAuthenticated(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        customer,
        isAuthenticated,
        isLoading,
        setLoading: setIsLoading,
        completeLogin,
        markAuthenticated,
        refreshProfile,
        signOut,
        sessionExpired,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
