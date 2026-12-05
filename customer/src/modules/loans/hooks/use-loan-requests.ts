import { useQuery } from "@tanstack/react-query";

import { QUERY_KEYS } from "@/common/config/queryKeys";
import * as loanRequestsApi from "@/modules/loans/services/loanRequestService";

export function useLoanRequests(loanId: number) {
  return useQuery({ queryKey: QUERY_KEYS.loanRequests(loanId), queryFn: () => loanRequestsApi.listLoanRequests(loanId), enabled: !!loanId });
}
