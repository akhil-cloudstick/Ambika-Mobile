import { useInfiniteQuery } from "@tanstack/react-query";

import { QUERY_KEYS } from "@/common/config/queryKeys";
import * as loansApi from "@/common/services/loanService";

const PAGE_SIZE = 10;
const ALL = "All";

// `filter` is the GET /customer/loans `status` param ("All" omits it); each filter pages from offset 0 on the server.
export function useLoanPages(filter: string) {
  return useInfiniteQuery({
    queryKey: QUERY_KEYS.loanPages(filter),
    queryFn: ({ pageParam }) => loansApi.listLoans({ status: filter === ALL ? undefined : filter, limit: PAGE_SIZE, offset: pageParam }),
    initialPageParam: 0,
    // Every filter switch asks the server again; the cached page only shows while that call is in flight.
    staleTime: 0,
    getNextPageParam: (last, all) => (last.hasMore ? all.reduce((n, p) => n + p.items.length, 0) : undefined),
  });
}
