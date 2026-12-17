import { useMutation } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api-client";
import type { MutationConfig } from "@/lib/react-query";

// POST /api/v1/draws/hold: true while the fire key is down (sent again as a beat), false when it is let go. While it is held
// the backend reveals the next cell at the set rate; the live state shows each winner.
export function holdFire(holding: boolean) {
  return apiFetch<{ holding: boolean }>("/api/v1/draws/hold", { method: "POST", json: { holding } });
}

export function useHoldFire(config: MutationConfig<typeof holdFire> = {}) {
  return useMutation({ ...config, mutationFn: holdFire });
}
