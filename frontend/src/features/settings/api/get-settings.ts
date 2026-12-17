import { queryOptions, useQuery } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api-client";
import type { DrawSettings } from "@/types/api";

import { settingsKeys } from "./settings-keys";

// GET /api/v1/settings
export function getSettings() {
  return apiFetch<DrawSettings>("/api/v1/settings");
}

export const getSettingsQueryOptions = () =>
  queryOptions({
    queryKey: settingsKeys.detail(),
    queryFn: getSettings,
  });

export function useSettings() {
  return useQuery(getSettingsQueryOptions());
}
