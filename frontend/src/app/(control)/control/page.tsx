import { ShowConsole } from "@/features/draws/components/control/show-console";
import { DarknessPresets } from "@/features/settings/components/darkness-presets";

// /control, Home: the programme's sections, their scenes and actions on the big screen.
export default function HomePage() {
  return <ShowConsole darkness={<DarknessPresets />} />;
}
