import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { apiFetch } from "@/lib/api-client";
import { translate } from "@/lib/i18n/translate";
import type { MutationConfig } from "@/lib/react-query";

import type { Participant } from "../types";
import { participantKeys } from "./participant-keys";

// backend PARTICIPANT_CODE_MAX_LENGTH, PARTICIPANT_NAME_MAX_LENGTH, PARTICIPANT_DEPARTMENT_MAX_LENGTH, PARTICIPANT_CODE_PATTERN
export const PARTICIPANT_LIMITS = { code: 8, name: 120, department: 120 } as const;
const CODE_PATTERN = /^[0-9A-Z#-]+$/;

const text = (max: number, tooLong: "participants.nameTooLong" | "participants.departmentTooLong") =>
  z
    .string()
    .transform((value) => value.normalize("NFC").replace(/\s+/g, " ").trim())
    .pipe(z.string().max(max, { error: () => translate(tooLong) }));

export const participantNameSchema = text(PARTICIPANT_LIMITS.name, "participants.nameTooLong");
export const participantDepartmentSchema = text(PARTICIPANT_LIMITS.department, "participants.departmentTooLong");

// Mirrors backend CreateParticipantRequestDto: the code is trimmed and upper-cased first, as the backend does.
export const createParticipantInputSchema = z.object({
  code: z
    .string()
    .transform((value) => value.trim().toUpperCase())
    .pipe(
      z
        .string()
        .min(1, { error: () => translate("participants.enterCode") })
        .max(PARTICIPANT_LIMITS.code, { error: () => translate("participants.reasons.CodeTooLong") })
        .regex(CODE_PATTERN, { error: () => translate("participants.reasons.CodeCharacters") }),
    ),
  name: participantNameSchema,
  department: participantDepartmentSchema,
});

export type CreateParticipantInput = z.input<typeof createParticipantInputSchema>;

// POST /api/v1/participants: one new participant, active.
export function createParticipant(data: z.output<typeof createParticipantInputSchema>) {
  return apiFetch<Participant>("/api/v1/participants", { method: "POST", json: data });
}

export function useCreateParticipant(config: MutationConfig<typeof createParticipant> = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...rest } = config;

  return useMutation({
    ...rest,
    mutationFn: createParticipant,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: participantKeys.all });
      onSuccess?.(...args);
    },
  });
}
