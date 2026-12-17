import { apiFetch } from "@/lib/api-client";
import type { MutationConfig } from "@/lib/react-query";

import type { LiveState } from "../types";
import { useLiveCommand } from "./live-command";

// POST /api/v1/draws/rerolls: cancel these winners (absent) and draw someone else for each. Up to 8 cards at once.
export function createReroll(positions: number[]) {
  return apiFetch<LiveState>("/api/v1/draws/rerolls", { method: "POST", json: { positions } });
}

export function useCreateReroll(config: MutationConfig<typeof createReroll> = {}) {
  return useLiveCommand(createReroll, config);
}
