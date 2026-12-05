import { apiRequestEnveloped as apiRequest } from "./httpClient";

// POST /customer/device-tokens: binds this device's FCM token to the signed-in customer (idempotent).
export function registerPushToken(token: string): Promise<void> {
  return apiRequest("/device-tokens", { method: "POST", body: { token, platform: "android" } });
}

// POST /customer/device-tokens/unregister: stops pushes to this device (sign-out).
export function unregisterPushToken(token: string): Promise<void> {
  return apiRequest("/device-tokens/unregister", { method: "POST", body: { token } });
}
