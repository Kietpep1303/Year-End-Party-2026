"use client";

import type { ReactNode } from "react";
import { MonitorPlayIcon } from "lucide-react";

import { Hint } from "@/components/data-display/hint";
import { ControlShell } from "@/components/layouts/control-shell";
import { Button } from "@/components/ui/button";
import { paths } from "@/config/paths";
import { LiveLink } from "@/features/draws/components/control/live-link";
import { useT } from "@/lib/i18n/use-t";

// The control panel's shell with its pages, the live link and the button that opens the big screen in a new window. The draw's
// pages (Control, Results, Settings) are sub-pages of the Scene page: its tab stays lit on them.
export function ControlFrame({ children }: { children: ReactNode }) {
  const t = useT();
  const items = [
    { href: paths.control.show.getHref(), label: t("nav.show"), match: [paths.control.draw.getHref()] },
    { href: paths.control.participants.getHref(), label: t("nav.participants") },
  ];

  return (
    <ControlShell
      appName={t("common.appName")}
      tag={t("nav.control")}
      navLabel={t("nav.mainNavigation")}
      items={items}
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
