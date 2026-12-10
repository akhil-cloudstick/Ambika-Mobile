import * as SecureStore from "expo-secure-store";

// The lender to sign in to: phones are unique only per lender (customerauth.ErrBusinessCodeRequired); selects, grants nothing.
const BUSINESS_CODE_KEY = "cloudhousecustomer_business_code";
// Same rule as the staff app's slug (frontend/common/services/tenantSession.ts): lowercase alphanumerics and dashes.
const CODE_PATTERN = /^[a-z0-9][a-z0-9-]*$/;

export function isValidBusinessCode(value: string): boolean {
  return CODE_PATTERN.test(value) && value.length <= 60;
}

export function normalizeBusinessCode(value: string): string {
  return value.trim().toLowerCase();
}

// Remembered after the first successful sign-in; only login and password reset send it.
export async function saveBusinessCode(code: string): Promise<void> {
  const normalized = normalizeBusinessCode(code);
  if (!isValidBusinessCode(normalized)) return;
  await SecureStore.setItemAsync(BUSINESS_CODE_KEY, normalized);
}

// Build-time lender (EXPO_PUBLIC_DEFAULT_BUSINESS_CODE). A build that has one (Ambika: one business,
// its own app) always uses it; otherwise the code a sign-in remembered.
function defaultBusinessCode(): string {
  const code = normalizeBusinessCode(process.env.EXPO_PUBLIC_DEFAULT_BUSINESS_CODE ?? "");
  return isValidBusinessCode(code) ? code : "";
}

export async function getBusinessCode(): Promise<string> {
  const configured = defaultBusinessCode();
  if (configured) return configured;
  const stored = await SecureStore.getItemAsync(BUSINESS_CODE_KEY);
  return stored && isValidBusinessCode(stored) ? stored : "";
}

export async function clearBusinessCode(): Promise<void> {
  await SecureStore.deleteItemAsync(BUSINESS_CODE_KEY);
}
