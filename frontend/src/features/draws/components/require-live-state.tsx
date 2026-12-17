"use client";

import type { ReactNode } from "react";

import { QueryBoundary } from "@/components/data-display/query-boundary";
import { useLiveState } from "@/features/draws/api/get-live-state";
import type { LiveState } from "@/features/draws/types";
import { useHydrated } from "@/hooks/use-hydrated";

// Renders children once the live state is in, and the error otherwise. Until hydration is over it shows the skeleton the
// server rendered: the control layout's live link fills the cache first, so the page may already have data by then.
export function RequireLiveState({ children }: { children: (state: LiveState) => ReactNode }) {
  const live = useLiveState();
  const hydrated = useHydrated();

  return (
    <QueryBoundary query={live} ready={hydrated}>
      {children}
    </QueryBoundary>
  );
}
