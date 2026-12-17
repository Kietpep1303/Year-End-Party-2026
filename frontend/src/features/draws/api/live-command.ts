import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { MutationConfig } from "@/lib/react-query";

import type { LiveState } from "../types";
import { acceptLiveState } from "./get-live-state";

// Every draw command answers with the live state after it: put it in the cache at once (the stream brings it too, a
// moment later), then call the caller's onSuccess.
export function useLiveCommand<TVariables>(
  mutationFn: (variables: TVariables) => Promise<LiveState>,
  config: MutationConfig<(variables: TVariables) => Promise<LiveState>> = {},
) {
  const queryClient = useQueryClient();
  const { onSuccess, ...rest } = config;

  return useMutation({
    ...rest,
    mutationFn,
    onSuccess: (...args) => {
      acceptLiveState(queryClient, args[0]);
      onSuccess?.(...args);
    },
  });
}
