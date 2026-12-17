import { cn } from "@/lib/utils";
import type { PrizeTier } from "@/types/api";

// A prize tier's metal (red, gold, silver, bronze, steel, graphite), as on the big screen's prize plate. Size it with className.
export function TierSwatch({ tier, className }: { tier: PrizeTier; className?: string }) {
  return <span aria-hidden data-tier={tier} className={cn("tier-swatch block shrink-0", className)} />;
}
