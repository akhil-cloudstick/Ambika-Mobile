import { apiRequestEnveloped as apiRequest, apiUrl } from "@/common/services/httpClient";
import { getToken } from "@/common/services/tokenStorage";

import type { Loan } from "@/common/types/loan-types";
import type { DownloadInfo, LoanPayment, LoanPaymentPage, RazorpayOrder, RazorpayPaymentType } from "@/common/types/payment-types";

export function createOrder(loanId: number, input: { amount: number; type: RazorpayPaymentType }): Promise<RazorpayOrder> {
  return apiRequest(`/loans/${loanId}/pay/create-order`, { method: "POST", body: input });
}

export function verifyPayment(
  loanId: number,
  input: { orderId: string; paymentId: string; signature: string; amount: number; type: RazorpayPaymentType }
): Promise<Loan> {
  return apiRequest(`/loans/${loanId}/pay/verify`, { method: "POST", body: input });
}

export function listLoanPayments(loanId: number): Promise<LoanPayment[]> {
  return apiRequest(`/loans/${loanId}/payments`);
}

export function listPayments(params: { limit: number; offset: number }): Promise<LoanPaymentPage> {
  return apiRequest("/payments", { params });
}

// The receipt is a raw PDF, so callers download it to a file with these headers instead of apiRequest.
export async function getReceiptDownloadInfo(paymentId: number): Promise<DownloadInfo> {
  const token = await getToken();
  const headers: Record<string, string> = { "ngrok-skip-browser-warning": "true" };
  if (token) headers.Authorization = `Bearer ${token}`;
  return { url: apiUrl(`/payments/${paymentId}/receipt`), headers };
}
