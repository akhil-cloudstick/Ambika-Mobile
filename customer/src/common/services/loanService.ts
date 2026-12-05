import { ApiError, apiRequestEnveloped as apiRequest } from "@/common/services/httpClient";

import type { Loan, LoanPage } from "@/common/types/loan-types";

// Server-side filtered: every status filter is its own call, never an in-memory filter.
// A reply that isn't a page fails the query instead of reaching useLoanPages' paging as `undefined` and crashing the screen.
export async function listLoans(params: { status?: string; limit: number; offset: number }): Promise<LoanPage> {
  const page = await apiRequest<LoanPage | undefined>("/loans", { params });
  if (!page || typeof page.hasMore !== "boolean") throw new ApiError(0, "Couldn't load your loans. Please try again.", page);
  return { ...page, items: page.items ?? [] };
}

// Without `limit` the backend returns every loan as a bare array.
export function listAllLoans(): Promise<Loan[]> {
  return apiRequest("/loans");
}

// 404s if the loan isn't the caller's own.
export function getLoan(id: number): Promise<Loan> {
  return apiRequest(`/loans/${id}`);
}
