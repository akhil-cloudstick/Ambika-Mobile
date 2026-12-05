import { apiRequestEnveloped as apiRequest } from "@/common/services/httpClient";

import type { LoanRequest } from "@/common/types/loan-types";

// Every Extension/Release request on the loan, newest first.
export function listLoanRequests(loanId: number): Promise<LoanRequest[]> {
  return apiRequest(`/loans/${loanId}/requests`);
}

export function requestExtension(loanId: number, input: { months: number; detail?: string }): Promise<LoanRequest> {
  return apiRequest(`/loans/${loanId}/extension-request`, { method: "POST", body: input });
}

// ornamentIds: the pieces to release; leaving some out makes it a partial release.
export function requestRelease(loanId: number, input: { detail?: string; ornamentIds?: number[] }): Promise<LoanRequest> {
  return apiRequest(`/loans/${loanId}/release-request`, { method: "POST", body: input });
}
