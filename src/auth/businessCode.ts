import * as SecureStore from "expo-secure-store";

/* The business this app is signed in to.
 *
 * A staff username/phone is unique only WITHIN a business, so once more than
 * one tenant runs on the backend it cannot tell which staff member is
 * signing in from the identifier alone — it answers "please use your
 * organisation's sign-in link, or enter your business code" instead
 * (auth.ErrBusinessCodeRequired), exactly as the web staff app does (see
 * frontend/common/services/tenantSession.ts).
 *
 * Remembered after the first successful sign-in so a returning staff member
 * never types it twice. Not a secret and not an authority: it selects which
 * business to authenticate against and grants nothing. Kept in SecureStore
 * only because that is what this app already uses for small values (see
 * tokenStorage.ts).
 */
const BUSINESS_CODE_KEY = "cloudhousestaff_business_code";

/* The business code this build defaults to, from EXPO_PUBLIC_BUSINESS_CODE in
 * .env.local. The login screen hides the "Business code" field (see the
 * comment in app/(auth)/login.tsx) because this deployment serves one
 * business — but the backend only resolves the tenant by itself while it is
 * the ONLY one (auth.Service.resolveTenant), and this database now has
 * several. So staff type just username + password and the code comes from
 * here. Read at module load: EXPO_PUBLIC_* is inlined into the bundle at
 * build time, so changing it needs `expo start --clear`, not a reload. */
const ENV_BUSINESS_CODE = normalizeBusinessCode(process.env.EXPO_PUBLIC_BUSINESS_CODE ?? "");

/* Same rule as the web app's slug (frontend/common/services/tenantSession.ts)
 * and the customer app's lender code (customer-mobile/src/auth/businessCode.ts):
 * lowercase alphanumerics and dashes. Validated so a stray value is never
 * sent as a business code. */
const CODE_PATTERN = /^[a-z0-9][a-z0-9-]*$/;

export function isValidBusinessCode(value: string): boolean {
  return CODE_PATTERN.test(value) && value.length <= 60;
}

export function normalizeBusinessCode(value: string): string {
  return value.trim().toLowerCase();
}

export async function saveBusinessCode(code: string): Promise<void> {
  const normalized = normalizeBusinessCode(code);
  if (!isValidBusinessCode(normalized)) return;
  await SecureStore.setItemAsync(BUSINESS_CODE_KEY, normalized);
}

/* A code stored by an earlier successful sign-in wins over the env default, so
 * a device that has actually authenticated somewhere keeps working even if the
 * build's default later changes. ENV_BUSINESS_CODE is the fallback for a fresh
 * install — the case that was failing with "please use your organisation's
 * sign-in link, or enter your business code". */
export async function getBusinessCode(): Promise<string> {
  const stored = await SecureStore.getItemAsync(BUSINESS_CODE_KEY);
  if (stored && isValidBusinessCode(stored)) return stored;
  return isValidBusinessCode(ENV_BUSINESS_CODE) ? ENV_BUSINESS_CODE : "";
}

export async function clearBusinessCode(): Promise<void> {
  await SecureStore.deleteItemAsync(BUSINESS_CODE_KEY);
}
