// Mirrors backend/internal/loan/model.go's Ornament.
export type Ornament = {
  id: number;
  loanId: number;
  name: string;
  purity: string;
  grossWeight: number;
  deductionWeight: number;
  netWeight: number;
  quantity: number;
  goldValue: number;
  remarks?: string;
  /** Set once the ornament has been handed back (partial release). */
  releasedAt?: string | null;
};

// Mirrors backend/internal/loan/model.go's RequestApproval.
export type RequestApproval = {
  id: number;
  requestId: number;
  stage: string; // Extension: "LoanOfficer" | "BranchManager" | "Management"; Release: "Manager" | "Management"
  action: string; // "Approved" | "Rejected"
  actorEmployeeId: number;
  remarks?: string;
  createdAt: string;
};

// Mirrors backend/internal/loan/model.go's LoanRequest.
export type LoanRequest = {
  id: number;
  loanId: number;
  type: "Extension" | "Release";
  status: "Pending" | "Approved" | "Rejected";
  requestedBy: string;
  detail?: string;
  requestedExtensionMonths?: number | null;
  newDueDate?: string | null;
  approvalStage?: string; // Pending{LoanOfficer|BranchManager|Management|Manager} | Approved | Rejected
  charges: number;
  settlementAmount: number;
  remarks?: string;
  requestedAt: string;
  decidedAt?: string | null;
  createdAt: string;
};

// Mirrors backend/internal/loan/model.go's Loan (the fields this app reads).
export type Loan = {
  id: number;
  loanNumber: string;
  branchId: number;
  customerId: number;
  scheme?: { id: number; name: string };
  /** LTV % locked in when the loan opened — sets how much of the balance the gold left behind can carry. */
  schemeLtvPercent?: number;
  status: string;
  openedDate: string;
  dueDate: string;
  principalAmount: number;
  outstandingAmount: number;
  accruedInterest?: number;
  interestPaid?: number;
  accruedPenalInterest?: number;
  penalInterestPaid?: number;
  outstandingInterest?: number;
  outstandingPenalInterest?: number;
  /** Additional charges; every payment type clears these first. */
  outstandingProcessingFee?: number;
  totalOutstandingBalance?: number;
  settlementAmount?: number;
  totalPaid?: number;
  totalNetWeight?: number;
  totalGoldValue?: number;
  isDefaulted?: boolean;
  isOverdue?: boolean;
  isDueSoon?: boolean;
  daysOverdue?: number;
  bankPledgeStatus?: string;
  /** Signed copies the branch uploaded (/uploads/…), empty until then. */
  indemnityBondSignedUrl?: string;
  // Not in apiContract's generated key map, so it keeps its wire name.
  pledge_slip_signed_url?: string;
  ornaments?: Ornament[];
};

export type LoanPage = { items: Loan[]; hasMore: boolean };
