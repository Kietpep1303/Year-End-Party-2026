"use client";

import { RotateCcwIcon } from "lucide-react";
import { toast } from "sonner";

import { ConsoleNote } from "@/components/console/console-panel";
import { Button } from "@/components/ui/button";
import { useResetSettings } from "@/features/settings/api/reset-settings";
import { getErrorMessage } from "@/lib/api-error";
import { useT } from "@/lib/i18n/use-t";

// The settings back to the defaults, with a line saying what that drops.
export function ResetSettingsButton() {
  const t = useT();
  const reset = useResetSettings({
    onError: (error) => toast.error(getErrorMessage(error)),
    onSuccess: () => toast.success(t("settings.resetDone")),
  });

  return (
    <div className="flex shrink-0 items-center gap-3 border-t pt-4">
      <ConsoleNote className="flex-1">{t("settings.resetNote")}</ConsoleNote>
      <Button variant="outline" size="lg" disabled={reset.isPending} onClick={() => reset.mutate()}>
        <RotateCcwIcon data-icon="inline-start" />
        {t("settings.resetDefaults")}
      </Button>
    </div>
  );
}
