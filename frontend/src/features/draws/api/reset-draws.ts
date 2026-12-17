import { apiFetch } from "@/lib/api-client";
import type { MutationConfig } from "@/lib/react-query";

import type { LiveState } from "../types";
import { useLiveCommand } from "./live-command";

// POST /api/v1/draws/rounds: clear the results. The round ends (its winners may win again) and a new one starts with a new board.
export function resetDraws() {
  return apiFetch<LiveState>("/api/v1/draws/rounds", { method: "POST" });
}

export function useResetDraws(config: MutationConfig<typeof resetDraws> = {}) {
  return useLiveCommand(resetDraws, config);
}
