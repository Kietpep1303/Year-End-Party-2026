import { ConsoleGrid } from "@/components/console/console-panel";
import { DrawSettingsPanel, NameSettingsPanel } from "@/features/settings/components/settings-panels";

// /control/draw/settings: the Lucky Draw's own settings: how a winner's name comes in, and the board drawn on.
export default function DrawSettingsPage() {
  return (
    <ConsoleGrid className="flex-1 grid-cols-2 items-start">
      <NameSettingsPanel number="01" bodyClassName="justify-start gap-6" />
      <DrawSettingsPanel number="02" bodyClassName="justify-start gap-6" />
    </ConsoleGrid>
  );
}
