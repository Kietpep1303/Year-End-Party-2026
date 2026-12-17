"use client";

import type { ReactNode } from "react";

import { ControlSection } from "@/components/layouts/control-section";
import { paths } from "@/config/paths";
import { DRAW_SCENE } from "@/features/draws/components/control/show-script";
import { twoDigits } from "@/lib/format";
import { useT } from "@/lib/i18n/use-t";

// The draw's pages (Control, Results, Settings) are sub-pages of Scene 04 on the Scene page: "Open the draw page" there opens them,
// and the bar over them leads back.
export function DrawSection({ children }: { children: ReactNode }) {
  const t = useT();
  const items = [
    { href: paths.control.draw.getHref(), label: t("nav.draw") },
    { href: paths.control.results.getHref(), label: t("nav.results") },
    { href: paths.control.settings.getHref(), label: t("nav.settings") },
  ];

  return (
    <ControlSection
      backHref={paths.control.show.getHref()}
      backLabel={t("nav.backToShow")}
      eyebrow={t("draws.show.scene", { number: twoDigits(DRAW_SCENE) })}
      title={t("draws.show.scenes.Board")}
      navLabel={t("nav.drawNavigation")}
      items={items}
    >
      {children}
    </ControlSection>
  );
}
