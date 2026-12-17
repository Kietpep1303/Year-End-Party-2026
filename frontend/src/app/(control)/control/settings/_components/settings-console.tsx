"use client";

import { ConsoleCell, ConsoleGrid } from "@/components/console/console-panel";
import { PrizeNamesPanel } from "@/features/prizes/components/prize-names-panel";
import { DarknessPresets } from "@/features/settings/components/darkness-presets";
import { ResetSettingsButton } from "@/features/settings/components/reset-settings-button";
import { EffectsSettingsPanel, ScreenSettingsPanel } from "@/features/settings/components/settings-panels";
import { useT } from "@/lib/i18n/use-t";

// The programme's Settings as two columns that fill the window: the prize names; the big screen's background, then sound and
// fireworks and the way back to the defaults.
export function SettingsConsole() {
  const t = useT();

  return (
    <ConsoleGrid className="flex-1 grid-cols-[1.3fr_1fr] grid-rows-[auto_auto_auto_minmax(0,1fr)]">
      <PrizeNamesPanel className="row-span-4" />
      <ScreenSettingsPanel number="02" presets={<DarknessPresets />} bodyClassName="justify-start gap-5" />
      <EffectsSettingsPanel number="03" bodyClassName="gap-4" />
      <ConsoleCell label={t("settings.resetDefaults")} number="04">
        <ResetSettingsButton />
      </ConsoleCell>
    </ConsoleGrid>
  );
}
