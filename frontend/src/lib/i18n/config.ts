// Languages the UI is translated into. English is the source language: every key exists there first.
export const LOCALES = ["en", "vi"] as const;

export type Locale = (typeof LOCALES)[number];

// What the server renders, and what a first visit falls back to when the browser asks for neither language. Vietnamese:
// the event runs in Vietnamese (English stays the source language of the messages).
export const DEFAULT_LOCALE: Locale = "vi";

// Each language named in itself, for the language switcher.
export const LOCALE_NAMES: Record<Locale, string> = {
  en: "English",
  vi: "Tiếng Việt",
};

// The BCP 47 tag Intl formatters use. en-GB keeps the "02 Mar 2026" day-first dates the app was designed with.
export const INTL_LOCALES: Record<Locale, string> = {
  en: "en-GB",
  vi: "vi-VN",
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}
