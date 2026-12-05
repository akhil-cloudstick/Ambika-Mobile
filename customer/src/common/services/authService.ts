import { apiRequestEnveloped as apiRequest } from "@/common/services/httpClient";

import type { SessionResponse } from "@/common/types/auth-types";

// An empty businessCode is correct for a single-lender backend (see businessCode.ts).
export function login(phone: string, password: string, businessCode = ""): Promise<SessionResponse> {
  return apiRequest("/auth/login", { method: "POST", body: { phone, password, businessCode }, skipAuth: true });
}

// Sends a 6-digit reset code over WhatsApp.
export function forgotPassword(phone: string, businessCode = ""): Promise<string> {
  return apiRequest("/auth/forgot-password", { method: "POST", body: { phone, businessCode }, skipAuth: true });
}

// Revokes every device token of the customer, so the caller re-registers this device afterwards.
export function resetPassword(phone: string, code: string, newPassword: string, businessCode = ""): Promise<SessionResponse> {
  return apiRequest("/auth/reset-password", { method: "POST", body: { phone, code, newPassword, businessCode }, skipAuth: true });
}

// Must run while the fresh session token is held; the returned token goes behind a biometric gate.
export function registerDevice(deviceId: string): Promise<{ deviceToken: string }> {
  return apiRequest("/auth/register-device", { method: "POST", body: { deviceId } });
}

export function deviceLogin(deviceToken: string): Promise<SessionResponse> {
  return apiRequest("/auth/device-login", { method: "POST", body: { deviceToken }, skipAuth: true });
}

export function refresh(): Promise<{ token: string }> {
  return apiRequest("/auth/refresh", { method: "POST" });
}
