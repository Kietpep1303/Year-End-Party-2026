import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { apiFetch } from "@/lib/api-client";
import { translate } from "@/lib/i18n/translate";
import type { MutationConfig } from "@/lib/react-query";
import { BACKGROUND_COLORS, NAME_STYLES, type DrawSettings } from "@/types/api";

import { settingsKeys } from "./settings-keys";

// backend SETTINGS_LIMITS: [min, max] of every number setting.
export const SETTINGS_LIMITS = {
  winnersPerBoard: [30, 50],
  number: [0, 999999],
  firePerSecond: [1, 20],
  nameDelaySeconds: [0, 6],
  darknessPercent: [0, 60],
} as const;

const whole = ([min, max]: readonly [number, number]) =>
  z
    .number({ error: () => translate("settings.enterNumber") })
    .int({ error: () => translate("settings.wholeNumber") })
    .min(min, { error: () => translate("settings.between", { min, max }) })
    .max(max, { error: () => translate("settings.between", { min, max }) });

// Mirrors backend UpdateSettingsRequestDto: every field optional, the screen sends only what changed (the number range as a pair).
export const updateSettingsInputSchema = z
  .object({
    winnersPerBoard: whole(SETTINGS_LIMITS.winnersPerBoard),
    minNumber: whole(SETTINGS_LIMITS.number),
    maxNumber: whole(SETTINGS_LIMITS.number),
    noRepeat: z.boolean(),
    firePerSecond: whole(SETTINGS_LIMITS.firePerSecond),
    nameDelaySeconds: whole(SETTINGS_LIMITS.nameDelaySeconds),
    nameStyle: z.enum(NAME_STYLES),
    backgroundColor: z.enum(BACKGROUND_COLORS),
    darknessPercent: whole(SETTINGS_LIMITS.darknessPercent),
    sound: z.boolean(),
    fireworks: z.boolean(),
  })
  .partial()
  .refine((value) => value.minNumber == null || value.maxNumber == null || value.minNumber <= value.maxNumber, {
    path: ["maxNumber"],
    error: () => translate("errors.numberRangeInvalid"),
  });

export type UpdateSettingsInput = z.infer<typeof updateSettingsInputSchema>;

// PATCH /api/v1/settings
export function updateSettings(data: UpdateSettingsInput) {
  return apiFetch<DrawSettings>("/api/v1/settings", { method: "PATCH", json: data });
}

// A setting applies as it is changed: the cache takes it at once (a stepper pressed fast stays in step), the server's answer
// replaces it once no other change is on the way, and a failed change is undone by reloading the settings.
export function useUpdateSettings(config: MutationConfig<typeof updateSettings> = {}) {
  const queryClient = useQueryClient();
  const { onMutate, onError, onSuccess, ...rest } = config;

  return useMutation({
    ...rest,
    mutationKey: settingsKeys.all,
    mutationFn: updateSettings,
    onMutate: async (...args) => {
      await queryClient.cancelQueries({ queryKey: settingsKeys.detail() });
      queryClient.setQueryData<DrawSettings>(settingsKeys.detail(), (current) => current && { ...current, ...args[0] });
      return onMutate?.(...args);
    },
    onError: (...args) => {
      queryClient.invalidateQueries({ queryKey: settingsKeys.detail() });
      onError?.(...args);
    },
    onSuccess: (...args) => {
      if (queryClient.isMutating({ mutationKey: settingsKeys.all }) <= 1) queryClient.setQueryData(settingsKeys.detail(), args[0]);
      onSuccess?.(...args);
    },
  });
}
