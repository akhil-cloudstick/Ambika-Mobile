import { apiRequestEnveloped as apiRequest } from "@/common/services/httpClient";

import type { IndemnityBondEsignCheck } from "@/modules/home/types/esign-types";

// Read-only poll of a staff-started eSign — backend/internal/loan/customer_handler.go's CustomerCheckIndemnityBondEsign.
export function checkIndemnityBondEsign(loanId: number, lang?: string) {
  const query = lang ? `?lang=${encodeURIComponent(lang)}` : "";
  return apiRequest<IndemnityBondEsignCheck>(`/loans/${loanId}/indemnity-bond/esign/status${query}`);
}
