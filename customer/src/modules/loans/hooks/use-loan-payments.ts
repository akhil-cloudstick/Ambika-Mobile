import { useQuery } from "@tanstack/react-query";

import { QUERY_KEYS } from "@/common/config/queryKeys";
import * as paymentsApi from "@/common/services/paymentService";

export function useLoanPayments(loanId: number) {
  return useQuery({ queryKey: QUERY_KEYS.loanPayments(loanId), queryFn: () => paymentsApi.listLoanPayments(loanId), enabled: !!loanId });
}
