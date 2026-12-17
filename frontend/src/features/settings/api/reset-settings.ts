import { useMutation, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api-client";
import type { MutationConfig } from "@/lib/react-query";
import type { DrawSettings } from "@/types/api";

import { settingsKeys } from "./settings-keys";

// POST /api/v1/settings/reset: back to the defaults.
export function resetSettings() {
  return apiFetch<DrawSettings>("/api/v1/settings/reset", { method: "POST" });
}

export function useResetSettings(config: MutationConfig<typeof resetSettings> = {}) {
  const queryClient = useQueryClient();
  const { onSuccess, ...rest } = config;

  return useMutation({
    ...rest,
    mutationFn: resetSettings,
    onSuccess: (...args) => {
      queryClient.setQueryData(settingsKeys.detail(), args[0]);
      onSuccess?.(...args);
    },
  });
}
