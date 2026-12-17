"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { isTypingTarget } from "@/hooks/use-key-press";

import { useHoldFire as useHoldFireMutation } from "@/features/draws/api/hold-fire";

// The backend stops firing 900 ms after the last beat (a lost "let go" cannot leave it firing), so a held key beats faster.
const BEAT_MS = 250;
// The keys that fire (as a presenter clicker sends them): on the Results page they press the reroll button instead.
export const FIRE_KEYS = [" ", "Enter", "PageDown", "ArrowRight", "ArrowDown"] as const;
const fireKeys = new Set<string>(FIRE_KEYS);

// The fire key: `start` while the button or a fire key (Space, Enter, Page Down, → or ↓, as a presenter clicker sends) is down,
// `stop` when it is let go or the window loses focus. While it is held the beat is sent every 250 ms.
export function useHoldFire({ enabled }: { enabled: boolean }) {
  const [holding, setHolding] = useState(false);
  const mutation = useHoldFireMutation();
  const { mutate } = mutation;
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const stop = useCallback(() => {
    if (!timer.current) return;
    clearInterval(timer.current);
    timer.current = null;
    setHolding(false);
    mutate(false);
  }, [mutate]);

  const start = useCallback(() => {
    if (timer.current || !enabled) return;
    setHolding(true);
    mutate(true);
    timer.current = setInterval(() => mutate(true), BEAT_MS);
  }, [enabled, mutate]);

  useEffect(() => {
    if (!enabled) stop();
  }, [enabled, stop]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!fireKeys.has(event.key) || event.repeat || event.ctrlKey || event.metaKey || event.altKey || isTypingTarget(event)) return;
      event.preventDefault();
      start();
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (fireKeys.has(event.key)) stop();
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", stop);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", stop);
      stop();
    };
  }, [start, stop]);

  return { holding, start, stop, error: mutation.error };
}
