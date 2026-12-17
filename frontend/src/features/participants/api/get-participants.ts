import { keepPreviousData, queryOptions, useQuery } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api-client";
import type { Paginated } from "@/types/api";

import type { Participant, ParticipantListParams } from "../types";
import { participantKeys } from "./participant-keys";

// GET /api/v1/participants
export function getParticipants(params: ParticipantListParams) {
  return apiFetch<Paginated<Participant>>("/api/v1/participants", { params });
}

export const getParticipantsQueryOptions = (params: ParticipantListParams) =>
  queryOptions({
    queryKey: participantKeys.list(params),
    queryFn: () => getParticipants(params),
    // Keep the current page on screen while the next one loads.
    placeholderData: keepPreviousData,
  });

export function useParticipants(params: ParticipantListParams) {
  return useQuery(getParticipantsQueryOptions(params));
}
