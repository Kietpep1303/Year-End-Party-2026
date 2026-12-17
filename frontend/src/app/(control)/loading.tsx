"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { useT } from "@/lib/i18n/use-t";

// While a control page loads: a block filling the console.
export default function ControlLoading() {
  const t = useT();
  return <Skeleton role="status" aria-label={t("common.loading")} className="w-full flex-1" />;
}
