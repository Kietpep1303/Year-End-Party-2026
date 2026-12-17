import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export const EMPTY_VALUE = "—";

// Placeholder for a field that has no value.
export function EmptyValue({ className }: { className?: string }) {
  return <span className={cn("text-placeholder", className)}>{EMPTY_VALUE}</span>;
}

// The trimmed text, or an EmptyValue when it is blank.
export function optionalText(value: string | null | undefined): ReactNode {
  const trimmed = value?.trim();
  return trimmed ? trimmed : <EmptyValue />;
}
