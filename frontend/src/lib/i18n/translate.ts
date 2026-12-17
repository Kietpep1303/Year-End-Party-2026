import { INTL_LOCALES, type Locale } from "./config";
import { DICTIONARIES, type Messages } from "./dictionaries";
import { formatMessage, type MessageParams } from "./format-message";
import { getRenderedLocale } from "./locale-store";

// Every translation key, as a dot path into the English dictionary: "common.cancel", "users.addUser".
type Leaves<T> = {
  [K in keyof T & string]: T[K] extends string ? K : `${K}.${Leaves<T[K]>}`;
}[keyof T & string];

export type MessageKey = Leaves<Messages>;
export type { MessageParams };

function lookup(messages: Messages, key: string): string | undefined {
  let node: unknown = messages;
  for (const part of key.split(".")) {
    if (typeof node !== "object" || node === null) return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === "string" ? node : undefined;
}

// The message for `key` in `locale`, with its {placeholders} filled. Falls back to English, then to the key itself.
export function translateIn(locale: Locale, key: MessageKey, params?: MessageParams): string {
  const message = lookup(DICTIONARIES[locale], key) ?? lookup(DICTIONARIES.en, key) ?? key;
  return formatMessage(message, params, INTL_LOCALES[locale]);
}

// For code outside components (error messages, validation schemas, formatters). Components use useT(), which also
// re-renders them when the language changes.
export function translate(key: MessageKey, params?: MessageParams): string {
  return translateIn(getRenderedLocale(), key, params);
}

// The Intl tag of the language being shown, for Intl formatters outside components.
export function currentIntlLocale(): string {
  return INTL_LOCALES[getRenderedLocale()];
}
