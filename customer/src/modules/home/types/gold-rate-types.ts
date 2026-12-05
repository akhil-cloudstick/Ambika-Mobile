// Mirrors backend/internal/goldrate/model.go's GoldRate.
export type GoldRate = {
  id: number;
  date: string;
  k24: number;
  setBy: string;
  createdAt: string;
};

export type GoldRateHistoryPage = {
  items: GoldRate[];
  hasMore: boolean;
};
