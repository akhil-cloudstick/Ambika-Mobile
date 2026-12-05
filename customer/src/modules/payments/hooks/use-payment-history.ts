import { useMemo } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";

import { QUERY_KEYS } from "@/common/config/queryKeys";
import * as paymentsApi from "@/common/services/paymentService";

const PAGE_SIZE = 10;

export function usePaymentHistory() {
  const query = useInfiniteQuery({
    queryKey: QUERY_KEYS.paymentPages,
    queryFn: ({ pageParam }) => paymentsApi.listPayments({ limit: PAGE_SIZE, offset: pageParam }),
    initialPageParam: 0,
    getNextPageParam: (last, all) => (last.hasMore ? all.reduce((n, p) => n + p.items.length, 0) : undefined),
  });
  const payments = useMemo(() => query.data?.pages.flatMap((p) => p.items) ?? [], [query.data]);
  return { ...query, payments };
}
