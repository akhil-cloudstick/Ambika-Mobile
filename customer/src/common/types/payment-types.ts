// Wire casing of the pay/create-order and pay/verify `type` — the same five types staff record
// (backend/modules/Loan/controllers/payment.go staffSelectablePaymentTypes); the backend maps the camel case back.
export type RazorpayPaymentType = "Partial" | "Interest" | "PenalInterest" | "Principal" | "FullSettlement";

export type RazorpayOrder = {
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
};

// Mirrors backend/internal/loan/model.go's LoanPayment (the fields this app reads).
export type LoanPayment = {
  id: number;
  loanId: number;
  loanNumber?: string;
  amount: number;
  type: string; // "Interest" | "Partial" | "Full Settlement" | ...
  method: string; // "UPI" / "Bank Transfer" for Razorpay, "Cash" / "Split" etc. for staff-recorded
  reference?: string;
  description?: string;
  paidOn: string;
  createdAt: string;
};

export type LoanPaymentPage = { items: LoanPayment[]; hasMore: boolean };

export type DownloadInfo = { url: string; headers: Record<string, string> };
