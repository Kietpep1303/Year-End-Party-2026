import { ShowPad } from "@/features/draws/components/control/show-pad";
import { DarknessPresets } from "@/features/settings/components/darkness-presets";

// /control/show: run the show on the big screen, scene by scene, up to the draw.
export default function ShowPage() {
  return <ShowPad darkness={<DarknessPresets />} />;
}
