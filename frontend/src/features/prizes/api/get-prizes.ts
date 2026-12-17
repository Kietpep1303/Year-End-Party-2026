import { queryOptions, useQuery } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api-client";
import type { Prize } from "@/types/api";

import { prizeKeys } from "./prize-keys";

// GET /api/v1/prizes: the six tiers, from the top.
export function getPrizes() {
  return apiFetch<Prize[]>("/api/v1/prizes");
}

export const getPrizesQueryOptions = () =>
  queryOptions({
    queryKey: prizeKeys.list(),
    queryFn: getPrizes,
  });

export function usePrizes() {
  return useQuery(getPrizesQueryOptions());
}
