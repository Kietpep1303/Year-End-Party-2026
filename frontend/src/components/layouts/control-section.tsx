"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeftIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { type ControlNavItem, ControlTabs } from "./control-tabs";

type ControlSectionProps = {
  // The page this section belongs to, and the way back to it ("Scene").
  backHref: string;
  backLabel: string;
  // Small and dim over the title ("Scene 04"), then the title ("Giải khuyến khích").
  eyebrow: string;
  title: string;
  navLabel: string;
  items: ControlNavItem[];
  className?: string;
  children: ReactNode;
};

// Sub-pages of one page of the control panel, under the top bar: a card with the way back, what they belong to and their own
// numbered tabs, then the sub-page, which fills the rest (never scrolls, like the shell).
export function ControlSection({ backHref, backLabel, eyebrow, title, navLabel, items, className, children }: ControlSectionProps) {
  return (
    <div className={cn("flex min-h-0 flex-1 flex-col gap-4", className)}>
      <div className="flex h-16 shrink-0 items-center gap-4 rounded-xl border bg-card px-2 shadow-card">
        <Button variant="outline" size="lg" className="h-12" nativeButton={false} render={<Link href={backHref} />}>
          <ArrowLeftIcon data-icon="inline-start" />
          {backLabel}
        </Button>
        <div className="flex min-w-0 flex-col border-l pl-4">
          <span className="text-xs font-medium tracking-wider text-dim uppercase">{eyebrow}</span>
          <span className="truncate text-base font-medium">{title}</span>
        </div>
        <ControlTabs label={navLabel} items={items} className="ml-auto" />
      </div>
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
