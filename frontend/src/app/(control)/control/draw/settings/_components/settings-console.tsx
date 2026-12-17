"use client";

import { ConsoleCell, ConsoleGrid } from "@/components/console/console-panel";
import { RosterEditor } from "@/features/participants/components/roster-editor";
import { PrizeNamesPanel } from "@/features/prizes/components/prize-names-panel";
import { ResetSettingsButton } from "@/features/settings/components/reset-settings-button";
import { SettingsPanels } from "@/features/settings/components/settings-panels";
import { useT } from "@/lib/i18n/use-t";

// The Settings page as three columns that fill the window: the prize names; the draw, the names and the screen; the participant
// list, with the settings' reset under it.
export function SettingsConsole() {
  const t = useT();

  return (
    <ConsoleGrid className="flex-1 grid-cols-[1.3fr_1fr_1.15fr] grid-rows-3">
      <PrizeNamesPanel className="col-start-1 row-span-3 row-start-1" />
      <SettingsPanels />
      <ConsoleCell label={t("participants.label")} number="05" title={t("participants.title")} className="col-start-3 row-span-3 row-start-1">
        <RosterEditor />
        <ResetSettingsButton />
      </ConsoleCell>
    </ConsoleGrid>
  );
}
