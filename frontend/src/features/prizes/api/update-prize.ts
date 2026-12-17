import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { apiFetch } from "@/lib/api-client";
import { translate } from "@/lib/i18n/translate";
import type { MutationConfig } from "@/lib/react-query";
import type { Prize, PrizeTier } from "@/types/api";

import { prizeKeys } from "./prize-keys";

// backend PRIZE_NAME_MAX_LENGTH
export const PRIZE_NAME_MAX_LENGTH = 80;

// backend PRIZE_DEFAULT_NAMES: what the screen shows for a tier left without a name.
export const PRIZE_DEFAULT_NAMES: Record<PrizeTier, string> = {
  Special: "Special Prize",
  First: "First Prize",
  Second: "Second Prize",
  Third: "Third Prize",
  Fourth: "Fourth Prize",
  Consolation: "Consolation Prize",
};

// Mirrors backend UpdatePrizeRequestDto. Empty: the tier's default name.
export const updatePrizeInputSchema = z.object({
  name: z
    .string()
    .trim()
    .max(PRIZE_NAME_MAX_LENGTH, { error: () => translate("prizes.maxChars", { max: PRIZE_NAME_MAX_LENGTH }) }),
});

export type UpdatePrizeInput = z.infer<typeof updatePrizeInputSchema>;

// PATCH /api/v1/prizes/:tier
export function updatePrize({ tier, data }: { tier: PrizeTier; data: UpdatePrizeInput }) {
  return apiFetch<Prize>(`/api/v1/prizes/${tier}`, { method: "PATCH", json: data });
}

// The display gets the new name through the live state (the backend pushes it). Here the saved prize goes into the list at
// once (its field shows the name the server kept), then the list is refetched.
export function useUpdatePrize(config: MutationConfig<typeof updatePrize> = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...rest } = config;

  return useMutation({
    ...rest,
    mutationFn: updatePrize,
    onSuccess: (...args) => {
      const saved = args[0];
      queryClient.setQueryData<Prize[]>(prizeKeys.list(), (list) => list?.map((prize) => (prize.tier === saved.tier ? saved : prize)));
      queryClient.invalidateQueries({ queryKey: prizeKeys.all });
      onSuccess?.(...args);
    },
  });
}
