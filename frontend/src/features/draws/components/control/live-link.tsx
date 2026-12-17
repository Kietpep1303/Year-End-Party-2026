"use client";

import { useLiveState } from "@/features/draws/api/get-live-state";
import { useLiveStream } from "@/features/draws/hooks/use-live-stream";
import { useT } from "@/lib/i18n/use-t";
import { cn } from "@/lib/utils";

// Opens the control panel's live stream (mounted once, in the top bar) and says whether a big screen is following: a green
// dot with a display open, amber with none, red while the server is out of reach.
export function LiveLink() {
  const t = useT();
  const connected = useLiveStream("control");
  const live = useLiveState();
  const displays = live.data?.displaysConnected ?? 0;
  const text = !connected ? t("draws.link.reconnecting") : displays > 0 ? t("draws.link.displays", { count: displays }) : t("draws.link.noDisplay");

  return (
    <span role="status" className="flex h-11 min-w-0 items-center gap-2 rounded-lg bg-secondary px-3.5 text-xs text-muted-foreground">
      <span
        aria-hidden
        className={cn(
          "size-2.5 shrink-0 rounded-full",
          !connected ? "bg-destructive shadow-[0_0_0.75rem_var(--color-destructive)]" : displays > 0 ? "bg-success shadow-[0_0_0.75rem_var(--color-success)]" : "bg-warning shadow-[0_0_0.75rem_var(--color-warning)]",
        )}
      />
      <span className="truncate">{text}</span>
    </span>
  );
}
