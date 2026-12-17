// Display formatters shared by every feature. They follow the language shown (see lib/i18n): switching language
// remounts the tree, so everything formatted here is formatted again.
import { currentIntlLocale } from "@/lib/i18n/translate";

const formatters = new Map<string, Intl.DateTimeFormat>();

function dateTimeFormat(name: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const locale = currentIntlLocale();
  const key = `${locale}:${name}`;
  let format = formatters.get(key);
  if (!format) {
    format = new Intl.DateTimeFormat(locale, options);
    formatters.set(key, format);
  }
  return format;
}

// "2026-03-02T08:00:00.000Z" -> "02 Mar 2026" (vi: "02 thg 3, 2026").
export function formatDate(value: string): string {
  return dateTimeFormat("date", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value));
}

// "2026-03-02" -> "02/03/2026" (en-GB and vi alike): a date in a narrow table column, where "02 thg 3, 2026" would be cut.
export function formatNumericDate(value: string): string {
  return dateTimeFormat("numericDate", { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(value));
}

// "2026-03-02T08:00:00.000Z" -> "02 Mar 2026, 15:00" (in the browser's time zone).
export function formatDateTime(value: string): string {
  return dateTimeFormat("dateTime", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

// A number with the separators of the language shown: 12,345 (vi: 12.345).
export function formatNumber(value: number): string {
  return value.toLocaleString(currentIntlLocale());
}

// Lowercase and strip diacritics so "ke toan" finds "Kế toán". For searching in lists.
export function foldText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/đ/g, "d")
    .toLowerCase();
}

// "2026-03-02T08:00:00.000Z" -> "15:00" (in the browser's time zone).
export function formatTime(value: string): string {
  return dateTimeFormat("time", { hour: "2-digit", minute: "2-digit" }).format(new Date(value));
}

// A count or index in the console's two-digit style: 5 -> "05", 120 -> "120".
export function twoDigits(value: number): string {
  return String(value).padStart(2, "0");
}
