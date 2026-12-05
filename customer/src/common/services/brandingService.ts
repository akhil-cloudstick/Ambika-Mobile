import { fromApi } from "./apiContract";
import { apiRequestEnveloped as apiRequest, originFetch, resolveAssetUrl } from "./httpClient";

import type { Branding } from "@/common/types/branding-types";

// Post-login: the lender comes from the token, so there is no code param.
export function fetchMyBranding(): Promise<Branding> {
  return apiRequest<Branding>("/branding");
}

// Pre-login, by the last-used lender code; outside the /customer prefix, so it goes through originFetch.
export async function fetchPublicBranding(businessCode: string): Promise<Branding> {
  const res = await originFetch(`/public/branding/${encodeURIComponent(businessCode || "default")}`, {
    headers: { "ngrok-skip-browser-warning": "true" },
  });
  if (!res.ok) throw new Error(`branding ${res.status}`);
  const body = fromApi(await res.json()) as { data?: Branding };
  if (!body.data) throw new Error("branding: empty response");
  return body.data;
}

export function resolveLogoUrl(logoUrl: string | null | undefined): string | null {
  return resolveAssetUrl(logoUrl) ?? null;
}
