import { apiFetch } from "@/lib/api-client";
import type { MutationConfig } from "@/lib/react-query";

import type { LiveState } from "../types";
import { useLiveCommand } from "./live-command";

// POST /api/v1/draws/rerolls/stop: the rolling cards stop and show the new winners.
export function stopReroll() {
  return apiFetch<LiveState>("/api/v1/draws/rerolls/stop", { method: "POST" });
}

export function useStopReroll(config: MutationConfig<typeof stopReroll> = {}) {
  return useLiveCommand(stopReroll, config);
}
