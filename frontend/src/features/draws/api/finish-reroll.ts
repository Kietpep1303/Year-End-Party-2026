import { apiFetch } from "@/lib/api-client";
import type { MutationConfig } from "@/lib/react-query";

import type { LiveState } from "../types";
import { useLiveCommand } from "./live-command";

// POST /api/v1/draws/rerolls/finish: the new winners go back to their places on the board.
export function finishReroll() {
  return apiFetch<LiveState>("/api/v1/draws/rerolls/finish", { method: "POST" });
}

export function useFinishReroll(config: MutationConfig<typeof finishReroll> = {}) {
  return useLiveCommand(finishReroll, config);
}
