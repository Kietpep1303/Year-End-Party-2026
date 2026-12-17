import { keepPreviousData, queryOptions, useQuery } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api-client";
import type { PrizeTier } from "@/types/api";

import type { DrawResults } from "../types";
import { drawKeys } from "./draw-keys";

// GET /api/v1/draws/results
export function getDrawResults(prizeTier: PrizeTier) {
  return apiFetch<DrawResults>("/api/v1/draws/results", { params: { prizeTier } });
}

// Only the board on the display changes while it is drawn, and the live state carries it: the earlier ones are loaded again when
// the round or the board on the display changes (`version`).
export const getDrawResultsQueryOptions = (prizeTier: PrizeTier, version: string) =>
  queryOptions({
    queryKey: drawKeys.results(prizeTier, version),
    queryFn: () => getDrawResults(prizeTier),
    staleTime: Infinity,
    placeholderData: keepPreviousData,
  });

export function useDrawResults(prizeTier: PrizeTier, version: string) {
  return useQuery(getDrawResultsQueryOptions(prizeTier, version));
}
