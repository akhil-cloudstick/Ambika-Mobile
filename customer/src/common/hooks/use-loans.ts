import { useQuery } from "@tanstack/react-query";

import { QUERY_KEYS } from "@/common/config/queryKeys";
import * as loansApi from "@/common/services/loanService";

export function useAllLoans() {
  return useQuery({ queryKey: QUERY_KEYS.allLoans, queryFn: loansApi.listAllLoans });
}
