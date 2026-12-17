"use client";

import type { ReactNode } from "react";
import { CircleAlert } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { getErrorMessage } from "@/lib/api-error";
import { useT } from "@/lib/i18n/use-t";
import { cn } from "@/lib/utils";

type QueryBoundaryProps<T> = {
  // A React Query result (or anything shaped like one).
  query: { data: T | undefined; isError: boolean; error: unknown };
  // false keeps the skeleton even with data (see RequireLiveState: until hydration is over).
  ready?: boolean;
  skeletonClassName?: string;
  // A function, so the tree below receives the loaded data, never undefined.
  children: (data: T) => ReactNode;
};

// What a panel shows for its query: the error, a skeleton filling the space while it loads, then the children with the data.
export function QueryBoundary<T>({ query, ready = true, skeletonClassName, children }: QueryBoundaryProps<T>) {
  const t = useT();

  if (query.isError) {
    return (
      <Alert variant="destructive">
        <CircleAlert />
        <AlertTitle>{t("common.somethingWentWrong")}</AlertTitle>
        <AlertDescription>{getErrorMessage(query.error)}</AlertDescription>
      </Alert>
    );
  }
  if (!ready || query.data === undefined) return <Skeleton className={cn("min-h-24 w-full flex-1", skeletonClassName)} />;
  return children(query.data);
}
