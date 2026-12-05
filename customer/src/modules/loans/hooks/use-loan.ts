import { useQuery } from "@tanstack/react-query";

import { QUERY_KEYS } from "@/common/config/queryKeys";
import * as loansApi from "@/common/services/loanService";

export function useLoan(loanId: number) {
  return useQuery({ queryKey: QUERY_KEYS.loan(loanId), queryFn: () => loansApi.getLoan(loanId), enabled: !!loanId });
}
