"use client";

import { toast } from "sonner";

import { useSettings } from "@/features/settings/api/get-settings";
import { useUpdateSettings } from "@/features/settings/api/update-settings";
import { getErrorMessage } from "@/lib/api-error";
import { useT } from "@/lib/i18n/use-t";
import { cn } from "@/lib/utils";

// Three set darknesses of the big screen's red background, each with the red it gives. The Settings page sets any value.
const PRESETS = [
  { key: "light", percent: 10, swatch: "bg-[linear-gradient(90deg,#e00a14,#b4040e)]" },
  { key: "normal", percent: 22, swatch: "bg-[linear-gradient(90deg,#b8080f,#8c030b)]" },
  { key: "dark", percent: 40, swatch: "bg-[linear-gradient(90deg,#8a060c,#5e0207)]" },
] as const;

// How dark the big screen's background is, in one tap: Light, Normal or Dark. Applies at once.
export function DarknessPresets({ className }: { className?: string }) {
  const t = useT();
  const settings = useSettings();
  const update = useUpdateSettings({ onError: (error) => toast.error(getErrorMessage(error)) });
  const current = settings.data?.darknessPercent;

  return (
    <div role="radiogroup" aria-label={t("settings.darknessPercent")} className={cn("grid grid-cols-3 gap-2", className)}>
      {PRESETS.map((preset) => {
        const checked = current === preset.percent;
        return (
          <button
            key={preset.key}
            type="button"
            role="radio"
            aria-checked={checked}
            disabled={!settings.data}
            onClick={() => !checked && update.mutate({ darknessPercent: preset.percent })}
            className={cn(
              "flex h-16 min-w-0 flex-col items-start justify-center gap-1.5 rounded-lg bg-secondary px-3 text-left transition-colors outline-none",
              "enabled:hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50",
              checked && "bg-primary-subtle inset-ring inset-ring-primary/45 enabled:hover:bg-primary-subtle",
            )}
          >
            <span className="flex w-full items-center gap-1.5">
              <span aria-hidden className={cn("h-3.5 min-w-0 flex-1 rounded", preset.swatch)} />
              <small className={cn("shrink-0 text-xs text-dim", checked && "text-info")}>{preset.percent}%</small>
            </span>
            <span className="w-full truncate text-sm font-medium">{t(`settings.darknessPresets.${preset.key}`)}</span>
          </button>
        );
      })}
    </div>
  );
}
