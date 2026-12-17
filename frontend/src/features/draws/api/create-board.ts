import { apiFetch } from "@/lib/api-client";
import type { MutationConfig } from "@/lib/react-query";

import type { LiveState } from "../types";
import { useLiveCommand } from "./live-command";

// POST /api/v1/draws/boards: a new board of winners, after the current one.
export function createBoard() {
  return apiFetch<LiveState>("/api/v1/draws/boards", { method: "POST" });
}

export function useCreateBoard(config: MutationConfig<typeof createBoard> = {}) {
  return useLiveCommand(createBoard, config);
}
