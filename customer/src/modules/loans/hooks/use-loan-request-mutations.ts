import { useMutation, useQueryClient } from "@tanstack/react-query";

import { QUERY_KEYS } from "@/common/config/queryKeys";
import * as loanRequestsApi from "@/modules/loans/services/loanRequestService";

export function useRequestExtension(loanId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { months: number; detail?: string }) => loanRequestsApi.requestExtension(loanId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: QUERY_KEYS.loans }),
  });
}

export function useRequestRelease(loanId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { detail?: string; ornamentIds?: number[] }) => loanRequestsApi.requestRelease(loanId, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: QUERY_KEYS.loans }),
  });
}
