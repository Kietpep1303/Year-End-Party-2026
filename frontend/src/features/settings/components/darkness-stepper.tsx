"use client";

import { toast } from "sonner";

import { Stepper } from "@/components/forms/stepper";
import { useSettings } from "@/features/settings/api/get-settings";
import { SETTINGS_LIMITS, useUpdateSettings } from "@/features/settings/api/update-settings";
import { getErrorMessage } from "@/lib/api-error";
import { useT } from "@/lib/i18n/use-t";

// How dark the big screen's red background is, in steps of 5 %: on the Settings page and by the show's scenes. Applies at once.
export function DarknessStepper() {
  const t = useT();
  const settings = useSettings();
  const update = useUpdateSettings({ onError: (error) => toast.error(getErrorMessage(error)) });

  return (
    <Stepper
      label={t("settings.darknessPercent")}
      value={settings.data?.darknessPercent ?? 0}
      min={SETTINGS_LIMITS.darknessPercent[0]}
      max={SETTINGS_LIMITS.darknessPercent[1]}
      step={5}
      unit={t("settings.percentUnit")}
      disabled={!settings.data}
      onChange={(darknessPercent) => update.mutate({ darknessPercent })}
    />
  );
}
