import { useQuery } from "@tanstack/react-query";

import * as goldRateApi from "@/modules/home/services/goldRateService";
import { QUERY_KEYS } from "@/common/config/queryKeys";

export function useGoldRateLatest() {
  return useQuery({ queryKey: QUERY_KEYS.goldRateLatest, queryFn: goldRateApi.getLatest });
}
