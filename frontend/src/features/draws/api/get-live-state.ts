import { queryOptions, useQuery, type QueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api-client";

import type { LiveState } from "../types";
import { drawKeys } from "./draw-keys";

// GET /api/v1/draws/live
export function getLiveState() {
  return apiFetch<LiveState>("/api/v1/draws/live");
}

export const getLiveStateQueryOptions = () =>
  queryOptions({
    queryKey: drawKeys.live(),
    queryFn: getLiveState,
    // The event stream (useLiveStream) keeps it fresh.
    staleTime: Infinity,
  });

// Put a snapshot in the cache unless a newer one is already there (the stream and a command's answer can cross).
export function acceptLiveState(queryClient: QueryClient, state: LiveState) {
  queryClient.setQueryData<LiveState>(drawKeys.live(), (current) => (current && current.revision > state.revision ? current : state));
}

export function useLiveState() {
  return useQuery(getLiveStateQueryOptions());
}
