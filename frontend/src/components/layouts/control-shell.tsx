"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { LanguageSwitcher } from "@/components/forms/language-switcher";
import { cn } from "@/lib/utils";

import { type ControlNavItem, ControlTabs } from "./control-tabs";

export type { ControlNavItem };

type ControlShellProps = {
  appName: string;
  // Small and dim after the name ("Control").
  tag: string;
  navLabel: string;
  items: ControlNavItem[];
  // Right of the tabs: the link status, the button that opens the display.
  actions?: ReactNode;
  // Only to fit it somewhere smaller than the window (the UI Kit).
  className?: string;
  children: ReactNode;
};

// The control panel's frame, a console that fills the window and never scrolls: one card with the brand, the numbered
// page tabs and the actions, then the page, which fills the rest. Knows nothing of features: the layout passes the tabs and actions.
export function ControlShell({ appName, tag, navLabel, items, actions, className, children }: ControlShellProps) {
  return (
    <div className={cn("console-backdrop relative flex h-dvh flex-col gap-4 overflow-hidden px-6 pt-5 pb-6", className)}>
      <header className="flex h-[4.5rem] shrink-0 items-center gap-5 rounded-xl border bg-card px-3 shadow-card">
        <Link href={items[0]?.href ?? "/"} className="flex items-center gap-3 rounded-lg text-lg font-medium whitespace-nowrap outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
          <span aria-hidden className="brand-tile relative size-12 shrink-0 overflow-hidden rounded-lg">
            {/* eslint-disable-next-line @next/next/no-img-element -- a small static mark, no optimisation needed */}
            <img src="/milwaukee-logo.png" alt="" className="absolute top-1/2 left-[8%] w-[84%] -translate-y-1/2 brightness-0 invert" />
          </span>
          {appName}
          <span className="hidden text-sm font-normal text-dim 2xl:inline">{tag}</span>
        </Link>
        <ControlTabs label={navLabel} items={items} />
        <div className="ml-auto flex min-w-0 items-center gap-3">
          {actions}
          <LanguageSwitcher />
        </div>
      </header>
      <main className="flex min-h-0 flex-1 flex-col">{children}</main>
    </div>
  );
}
