import { useMutation, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api-client";
import type { MutationConfig } from "@/lib/react-query";

import type { Participant } from "../types";
import { participantKeys } from "./participant-keys";

// Mirrors backend UpdateParticipantRequestDto: only the fields sent change (the code never does).
export type UpdateParticipantInput = Partial<Pick<Participant, "name" | "department" | "isActive">>;

// PATCH /api/v1/participants/:id
export function updateParticipant({ id, data }: { id: string; data: UpdateParticipantInput }) {
  return apiFetch<Participant>(`/api/v1/participants/${id}`, { method: "PATCH", json: data });
}

export function useUpdateParticipant(config: MutationConfig<typeof updateParticipant> = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, onError, ...rest } = config;

  return useMutation({
    ...rest,
    mutationFn: updateParticipant,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: participantKeys.all });
      onSuccess?.(...args);
    },
    // A participant gone meanwhile (or any failure): the sheet shows the list as it is.
    onError: (...args) => {
      queryClient.invalidateQueries({ queryKey: participantKeys.all });
      onError?.(...args);
    },
  });
}
