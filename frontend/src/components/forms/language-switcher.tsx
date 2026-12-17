"use client";

import { cloneElement, type ReactElement, type ReactNode } from "react";
import { ArrowLeftRightIcon, LanguagesIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { LOCALE_NAMES, LOCALES } from "@/lib/i18n/config";
import { useLocale } from "@/lib/i18n/i18n-provider";
import { useT } from "@/lib/i18n/use-t";
import { cn } from "@/lib/utils";

type LanguageSwitcherProps = {
  // The button that switches. Defaults to an outline button with the language's name.
  render?: ReactElement<{
    onClick?: () => void;
    lang?: string;
    children?: ReactNode;
  }>;
  // What the custom `render` button shows.
  children?: ReactNode;
  className?: string;
};

// The ⇄ beside a language's name, telling that a click switches it to the other one.
export function LanguageSwapIcon({ className }: { className?: string }) {
  return <ArrowLeftRightIcon aria-hidden className={cn("size-3.5 shrink-0", className)} />;
}

// Switches the UI language on a click: English to Tiếng Việt and back (with more languages, on to the next one).
// The choice is kept in this browser.
export function LanguageSwitcher({ render, children, className }: LanguageSwitcherProps) {
  const t = useT();
  const { locale, setLocale } = useLocale();
  const next = LOCALES[(LOCALES.indexOf(locale) + 1) % LOCALES.length];
  const onClick = () => setLocale(next);

  if (render) return cloneElement(render, { onClick, children });
  return (
    <Button variant="outline" size="lg" onClick={onClick} aria-label={t("common.changeLanguage")} className={className}>
      <LanguagesIcon data-icon="inline-start" />
      {LOCALE_NAMES[locale]}
      <LanguageSwapIcon />
    </Button>
  );
}
