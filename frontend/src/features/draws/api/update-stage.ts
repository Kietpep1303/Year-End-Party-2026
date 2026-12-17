import { apiFetch } from "@/lib/api-client";
import type { MutationConfig } from "@/lib/react-query";

import type { LiveState, UpdateStageInput } from "../types";
import { useLiveCommand } from "./live-command";

// PATCH /api/v1/draws/stage: show or hide the header and the board, take down the page before the board, pick the prize on screen, play a scene of the show or freeze it.
export function updateStage(data: UpdateStageInput) {
  return apiFetch<LiveState>("/api/v1/draws/stage", { method: "PATCH", json: data });
}

export function useUpdateStage(config: MutationConfig<typeof updateStage> = {}) {
  return useLiveCommand(updateStage, config);
}
