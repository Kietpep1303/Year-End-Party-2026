"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeftIcon } from "lucide-react";

import { LanguageSwitcher } from "@/components/forms/language-switcher";
import { Hint } from "@/components/data-display/hint";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { type ControlNavItem, ControlTabs } from "./control-tabs";

export type { ControlNavItem };

// A part of the panel with its own pages (the Lucky Draw's): the way back to Home, and what the pages belong to.
export type ControlShellBack = {
  href: string;
  label: string;
  // Small and dim over the title ("Lucky Draw · Scene 04"), then the title ("Giải khuyến khích").
  eyebrow: string;
  title: string;
};

type ControlShellProps = {
  appName: string;
  navLabel: string;
  items: ControlNavItem[];
  // In a part with its own pages: the arrow back and its name, between the brand and the tabs.
  back?: ControlShellBack;
  // Right of the tabs: the link status, the button that opens the display.
  actions?: ReactNode;
  // Only to fit it somewhere smaller than the window (the UI Kit).
  className?: string;
  children: ReactNode;
};

// The control panel's frame, a console that fills the window and never scrolls: one card with the brand, the numbered
// page tabs (and in a part with its own pages, the way back) and the actions, then the page, which fills the rest. Knows nothing
// of features: the layout passes the tabs and actions.
export function ControlShell({ appName, navLabel, items, back, actions, className, children }: ControlShellProps) {
  return (
    <div className={cn("console-backdrop relative flex h-dvh flex-col gap-4 overflow-hidden px-6 pt-5 pb-6", className)}>
      <header className="flex h-[4.5rem] shrink-0 items-center gap-4 rounded-xl border bg-card px-3 shadow-card">
        <Link
          href={back?.href ?? items[0]?.href ?? "/"}
          className="flex shrink-0 items-center gap-3 rounded-lg text-lg font-semibold tracking-tight whitespace-nowrap outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <span aria-hidden className="brand-tile relative size-12 shrink-0 overflow-hidden rounded-lg">
            {/* eslint-disable-next-line @next/next/no-img-element -- a small static mark, no optimisation needed */}
            <img src="/milwaukee-logo.png" alt="" className="absolute top-1/2 left-[8%] w-[84%] -translate-y-1/2 brightness-0 invert" />
          </span>
          <span className={cn(back && "hidden 2xl:inline")}>{appName}</span>
        </Link>
        {back && (
          <div className="flex min-w-0 shrink items-center gap-3 border-l pl-4">
            <Hint label={back.label} side="bottom">
              <Button variant="outline" size="icon-lg" className="size-12" aria-label={back.label} nativeButton={false} render={<Link href={back.href} />}>
                <ArrowLeftIcon />
              </Button>
            </Hint>
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-xs font-medium tracking-wider text-dim uppercase">{back.eyebrow}</span>
              <span className="truncate text-base leading-snug font-semibold">{back.title}</span>
            </div>
          </div>
        )}
        <ControlTabs label={navLabel} items={items} className={cn(back && "ml-auto")} />
        <div className={cn("flex min-w-0 shrink-0 items-center gap-3", !back && "ml-auto")}>
          {actions}
          <LanguageSwitcher />
        </div>
      </header>
      <main className="flex min-h-0 flex-1 flex-col">{children}</main>
    </div>
  );
}
