"use client";

import { CircleAlert } from "lucide-react";

import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/api-error";
import { useT } from "@/lib/i18n/use-t";

// Catches render errors of any control page.
export default function ControlError({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useT();
  return (
    <Alert variant="destructive">
      <CircleAlert />
      <AlertTitle>{t("common.somethingWentWrong")}</AlertTitle>
      <AlertDescription>{getErrorMessage(error)}</AlertDescription>
      <AlertAction>
        <Button variant="outline" size="sm" onClick={() => retry()}>
          {t("common.retry")}
        </Button>
      </AlertAction>
    </Alert>
  );
}
