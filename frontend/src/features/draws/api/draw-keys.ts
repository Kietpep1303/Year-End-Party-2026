import type { PrizeTier } from "@/types/api";

export const drawKeys = {
  all: ["draws"] as const,
  live: () => [...drawKeys.all, "live"] as const,
  // `version` names the moment the earlier boards last changed: the round and the board on the display.
  results: (prizeTier: PrizeTier, version: string) => [...drawKeys.all, "results", prizeTier, version] as const,
};
