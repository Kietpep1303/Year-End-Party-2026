"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { MonitorPlayIcon } from "lucide-react";

import { Hint } from "@/components/data-display/hint";
import { ControlShell, type ControlShellBack } from "@/components/layouts/control-shell";
import { Button } from "@/components/ui/button";
import { paths } from "@/config/paths";
import { useLiveState } from "@/features/draws/api/get-live-state";
import { LiveLink } from "@/features/draws/components/control/live-link";
import { SHOW_ACTIONS, SHOW_SCENES, drawActionOf } from "@/features/draws/components/control/show-script";
import { useHydrated } from "@/hooks/use-hydrated";
import { twoDigits } from "@/lib/format";
import { useT } from "@/lib/i18n/use-t";

const isUnder = (pathname: string, route: string) => pathname === route || pathname.startsWith(`${route}/`);

// The control panel's shell. On Home's side its tabs are Home, Participants and Settings. The Lucky Draw's pages (opened from a
// draw scene's action) have their own tabs (Controller, Participants, Results, Settings) and the arrow back to Home, with the draw
// scene of the prize on the stage. Then the live link and the button that opens the big screen in a new window.
export function ControlFrame({ children }: { children: ReactNode }) {
  const t = useT();
  const pathname = usePathname();
  const live = useLiveState();
  // The server renders without the live state (client-only): the first draw scene until it comes.
  const hydrated = useHydrated();
  const inDraw = isUnder(pathname, paths.control.draw.root.getHref());

  const items = inDraw
    ? [
        { href: paths.control.draw.controller.getHref(), label: t("nav.controller") },
        { href: paths.control.draw.participants.getHref(), label: t("nav.participants") },
        { href: paths.control.draw.results.getHref(), label: t("nav.results") },
        { href: paths.control.draw.settings.getHref(), label: t("nav.settings") },
      ]
    : [
        { href: paths.control.home.getHref(), label: t("nav.home") },
        { href: paths.control.participants.getHref(), label: t("nav.participants") },
        { href: paths.control.settings.getHref(), label: t("nav.settings") },
      ];

  const draw = drawActionOf(hydrated ? live.data?.stage.prizeTier : undefined);
  // The prize's own scene names it ("Giải khuyến khích"), shorter than the draw scene's name.
  const prizeScene = SHOW_ACTIONS.find((action) => action.cue === "Prize" && action.tier === draw.tier) ?? draw;
  const back: ControlShellBack | undefined = inDraw
    ? {
        href: paths.control.home.getHref(),
        label: t("nav.backHome"),
        eyebrow: `${t("draws.show.sections.LuckyDraw")} · ${t("draws.show.scene", { number: twoDigits(draw.scene) })}`,
        title: t(`draws.show.scenes.${SHOW_SCENES[prizeScene.scene].id}`),
      }
    : undefined;

  return (
    <ControlShell
      appName={t("common.appName")}
      navLabel={inDraw ? t("nav.drawNavigation") : t("nav.mainNavigation")}
      items={items}
      back={back}
      actions={
        <>
          <LiveLink />
          {/* Icon only under 2xl, where the bar is tight. */}
          <Hint label={t("nav.openDisplay")} side="bottom">
            <Button
              variant="outline"
              size="lg"
              className="h-11"
              aria-label={t("nav.openDisplay")}
              nativeButton={false}
              render={<a href={paths.display.getHref()} target="_blank" rel="noreferrer" />}
            >
              <MonitorPlayIcon data-icon="inline-start" />
              <span className="hidden 2xl:inline">{t("nav.openDisplay")}</span>
            </Button>
          </Hint>
        </>
      }
    >
      {children}
    </ControlShell>
  );
}
