"use client";

import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";

import { LanguageSwitcher } from "@/components/forms/language-switcher";
import { NotFoundScreen } from "@/components/layouts/not-found-screen";
import { Button } from "@/components/ui/button";
import { paths } from "@/config/paths";
import { useT } from "@/lib/i18n/use-t";

// The app's 404: any URL no route matches, and any page that calls notFound().
export function NotFoundView() {
  const t = useT();
  return (
    <NotFoundScreen
      title={t("common.notFoundTitle")}
      description={t("common.notFoundDescription")}
      corner={<LanguageSwitcher />}
      actions={
        <Button
          size="lg"
          className="rounded-full px-4"
          nativeButton={false}
          render={<Link href={paths.home.getHref()} />}
        >
          <ArrowLeftIcon data-icon="inline-start" />
          {t("common.goHome")}
        </Button>
      }
    />
  );
}
