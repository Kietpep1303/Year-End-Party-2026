// React Query setup shared by every feature: the client defaults and the helper types that
// let a feature's useXxx hook accept extra options from its caller.

import {
  QueryClient,
  type DefaultOptions,
  type UseMutationOptions,
} from "@tanstack/react-query";

import { isApiError } from "@/lib/api-error";

export const queryConfig = {
  queries: {
    staleTime: 30_000,
    refetchOnWindowFocus: false,
    // A 4xx will not fix itself on retry; a network blip might.
    retry: (failureCount, error) =>
      !(isApiError(error) && error.status < 500) && failureCount < 1,
  },
} satisfies DefaultOptions;

export function makeQueryClient(): QueryClient {
  return new QueryClient({ defaultOptions: queryConfig });
}

// The resolved type of an async function: ApiFnReturnType<typeof getLocations>.
export type ApiFnReturnType<FnType extends (...args: never[]) => Promise<unknown>> = Awaited<
  ReturnType<FnType>
>;

// Options a caller may pass to a feature mutation hook, minus mutationFn which the hook owns.
export type MutationConfig<MutationFnType extends (...args: never[]) => Promise<unknown>> = Omit<
  UseMutationOptions<ApiFnReturnType<MutationFnType>, Error, Parameters<MutationFnType>[0]>,
  "mutationFn"
>;
