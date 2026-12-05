import { useQuery } from "@tanstack/react-query";

import { QUERY_KEYS } from "@/common/config/queryKeys";
import { useAuth } from "@/common/providers/AuthProvider";
import * as profileApi from "@/common/services/profileService";

// The signed-in customer from AuthProvider renders instantly while the full profile loads.
export function useProfile() {
  const { customer } = useAuth();
  return useQuery({
    queryKey: QUERY_KEYS.profile,
    queryFn: profileApi.getProfile,
    placeholderData: customer ?? undefined,
  });
}
