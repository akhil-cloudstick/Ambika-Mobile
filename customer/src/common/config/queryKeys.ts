// Every query key in the app; invalidating a prefix (e.g. QUERY_KEYS.loans) refreshes everything under it.
export const QUERY_KEYS = {
  loans: ["loans"] as const,
  allLoans: ["loans", "all"] as const,
  loanPages: (status: string) => ["loans", "pages", status] as const,
  loan: (loanId: number) => ["loans", "detail", loanId] as const,
  loanRequests: (loanId: number) => ["loans", "requests", loanId] as const,
  esign: (loanId: number) => ["loans", "esign", loanId] as const,
  payments: ["payments"] as const,
  paymentPages: ["payments", "pages"] as const,
  loanPayments: (loanId: number) => ["payments", "loan", loanId] as const,
  profile: ["profile"] as const,
  goldRateLatest: ["gold-rate", "latest"] as const,
  goldRateHistory: (limit: number) => ["gold-rate", "history", limit] as const,
};
