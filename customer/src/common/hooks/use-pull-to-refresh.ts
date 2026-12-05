import { useCallback, useRef, useState } from "react";

// Spins only for a user pull, not for background refetches after a payment or a retry.
export function usePullToRefresh(...refetchers: Array<() => Promise<unknown>>) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const refetchersRef = useRef(refetchers);
  refetchersRef.current = refetchers;

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await Promise.all(refetchersRef.current.map((refetch) => refetch()));
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  return { isRefreshing, handleRefresh };
}
