import { apiRequestEnveloped as apiRequest } from "@/common/services/httpClient";

import type { GoldRate, GoldRateHistoryPage } from "@/modules/home/types/gold-rate-types";

// GET /customer/gold-rate/latest — the current published 24K benchmark.
export function getLatest(): Promise<GoldRate> {
  return apiRequest("/gold-rate/latest");
}

// GET /customer/gold-rate/history?limit=N — newest first, goldrate.Handler.List's paginated shape.
export function getHistory(limit = 30): Promise<GoldRateHistoryPage> {
  return apiRequest("/gold-rate/history", { params: { limit } });
}
