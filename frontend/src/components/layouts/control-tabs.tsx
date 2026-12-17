"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

export type ControlNavItem = {
  href: string;
  label: string;
  // Other routes that light this tab too (a page and its sub-pages: "/control/draw" for the Scene tab).
  match?: string[];
};

const isActive = (item: ControlNavItem, pathname: string) =>
  item.href === pathname || (item.match ?? []).some((route) => pathname === route || pathname.startsWith(`${route}/`));

// The control panel's numbered page tabs (01 Scene, 02 Participants): the top bar's, and a section's under it.
export function ControlTabs({ label, items, className }: { label: string; items: ControlNavItem[]; className?: string }) {
  const pathname = usePathname();

  return (
    <nav aria-label={label} className={cn("flex h-12 gap-1 rounded-xl bg-background/60 p-1", className)}>
      {items.map((item, index) => {
        const active = isActive(item, pathname);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-2 rounded-lg px-4 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors outline-none",
              "hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary",
              active && "bg-primary text-primary-foreground shadow-[0_0.375rem_1.25rem_rgb(46_139_245/0.3)] hover:bg-primary hover:text-primary-foreground",
            )}
          >
            <span className={cn("text-xs text-dim tabular-nums", active && "text-primary-foreground/75")}>{String(index + 1).padStart(2, "0")}</span>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
