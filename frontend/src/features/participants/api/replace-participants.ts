import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { apiFetch } from "@/lib/api-client";
import { translate } from "@/lib/i18n/translate";
import type { MutationConfig } from "@/lib/react-query";

import type { ReplaceParticipantsResult } from "../types";
import { participantKeys } from "./participant-keys";

// backend ROSTER_TEXT_MAX_LENGTH
export const ROSTER_TEXT_MAX_LENGTH = 2_000_000;

// Mirrors backend ReplaceParticipantsRequestDto. Empty: nobody (the draw picks numbers from the range).
export const replaceParticipantsInputSchema = z.object({
  text: z.string().max(ROSTER_TEXT_MAX_LENGTH, { error: () => translate("participants.rosterTooLong") }),
});

export type ReplaceParticipantsInput = z.infer<typeof replaceParticipantsInputSchema>;

// PUT /api/v1/participants: the whole roster, one participant per line. Codes not in it become inactive.
export function replaceParticipants(data: ReplaceParticipantsInput) {
  return apiFetch<ReplaceParticipantsResult>("/api/v1/participants", { method: "PUT", json: data });
}

export function useReplaceParticipants(config: MutationConfig<typeof replaceParticipants> = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...rest } = config;

  return useMutation({
    ...rest,
    mutationFn: replaceParticipants,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: participantKeys.all });
      onSuccess?.(...args);
    },
  });
}
