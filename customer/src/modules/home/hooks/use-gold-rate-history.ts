import { useQuery } from "@tanstack/react-query";

import * as goldRateApi from "@/modules/home/services/goldRateService";
import { QUERY_KEYS } from "@/common/config/queryKeys";

export function useGoldRateHistory(limit: number, isEnabled = true) {
  return useQuery({
    queryKey: QUERY_KEYS.goldRateHistory(limit),
    queryFn: () => goldRateApi.getHistory(limit),
    enabled: isEnabled,
  });
}
