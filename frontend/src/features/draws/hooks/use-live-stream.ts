"use client";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { apiUrl } from "@/lib/api-client";
import { openEventStream } from "@/lib/event-stream";

import { acceptLiveState } from "../api/get-live-state";
import type { LiveClient, LiveState } from "../types";

// Keeps the live state (useLiveState) current from GET /api/v1/draws/events. Mount it once per screen. Returns whether the
// stream is up (false while the browser reconnects). A display counts itself in `displaysConnected`; the control panel does not.
export function useLiveStream(client: LiveClient): boolean {
  const queryClient = useQueryClient();
  const [connected, setConnected] = useState(false);

  useEffect(
    () =>
      openEventStream<LiveState>(apiUrl("/api/v1/draws/events", { client }), "live", {
        onMessage: (state) => acceptLiveState(queryClient, state),
        onOpen: () => setConnected(true),
        onDrop: () => setConnected(false),
      }),
    [client, queryClient],
  );

  return connected;
}
