import { apiRequestEnveloped as apiRequest } from "./httpClient";

import type { AadhaarStartResult, AadhaarStatusResult, Customer, PanVerifyResult } from "@/common/types/customer-types";

// GET /customer/profile: the caller's own CustomerResponse (backend/internal/customer/model.go), derived from the JWT.
export function getProfile(): Promise<Customer> {
  return apiRequest("/profile");
}

// POST /customer/profile/verify-pan: live Setu check of the on-file PAN (backend/internal/customer/service.go's VerifyPAN).
export function verifyPAN(): Promise<PanVerifyResult> {
  return apiRequest("/profile/verify-pan", { method: "POST" });
}

// POST /customer/profile/aadhaar/start: begins DigiLocker; redirectUrl is the app deep link it returns to.
export function startAadhaarVerify(redirectUrl: string): Promise<AadhaarStartResult> {
  return apiRequest("/profile/aadhaar/start", { method: "POST", body: { redirectUrl } });
}

// GET /customer/profile/aadhaar/status: polled after DigiLocker; `customer` only once status is "authenticated".
export function checkAadhaarVerify(): Promise<AadhaarStatusResult> {
  return apiRequest("/profile/aadhaar/status");
}
