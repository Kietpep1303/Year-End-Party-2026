"use client";

import {
  createContext,
  Fragment,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import type { Locale } from "./config";
import {
  getServerLocale,
  getStoredLocale,
  markRenderedLocale,
  setLocale,
  subscribeLocale,
} from "./locale-store";

type LocaleContextValue = { locale: Locale; setLocale: (locale: Locale) => void };

const LocaleContext = createContext<LocaleContextValue | null>(null);

// Holds the UI language. The server always renders the default language; the client switches to the stored one right
// after hydration, so the two never disagree mid-hydration.
export function I18nProvider({ children }: { children: ReactNode }) {
  const locale = useSyncExternalStore(subscribeLocale, getStoredLocale, getServerLocale);
  // Before the children render, so translate() and the formatters outside React use the same language as useT().
  markRenderedLocale(locale);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const value = useMemo(() => ({ locale, setLocale }), [locale]);

  return (
    <LocaleContext value={value}>
      {/* A new language remounts the tree, so every string (including dates and messages computed outside
          components, or cached in memos) is produced again. Query data lives above, in the QueryClient, and is kept. */}
      <Fragment key={locale}>{children}</Fragment>
    </LocaleContext>
  );
}

export function useLocale(): LocaleContextValue {
  const value = useContext(LocaleContext);
  if (!value) throw new Error("useLocale must be used inside <I18nProvider>.");
  return value;
}
