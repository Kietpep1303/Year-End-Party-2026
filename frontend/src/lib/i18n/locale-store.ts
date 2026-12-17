import { DEFAULT_LOCALE, isLocale, type Locale } from "./config";

// The chosen language lives in localStorage, per browser. There is no locale in the URL: this is an SPA, and
// links stay the same in both languages.
const STORAGE_KEY = "lucky-draw.locale";

const listeners = new Set<() => void>();
let stored: Locale | null = null;
// The language the tree is being rendered in right now. During hydration that is the server's language, not the
// stored one, so translate() outside React must read this, not the stored value. Set by I18nProvider.
let rendered: Locale = DEFAULT_LOCALE;

function readStored(): Locale {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    if (isLocale(value)) return value;
  } catch {
    // Storage blocked (private mode, policy): fall through to the browser language.
  }
  return window.navigator.language.toLowerCase().startsWith("vi") ? "vi" : DEFAULT_LOCALE;
}

// The language the user picked (or the browser's, on a first visit). Always the default on the server.
export function getStoredLocale(): Locale {
  if (typeof window === "undefined") return DEFAULT_LOCALE;
  stored ??= readStored();
  return stored;
}

export function getServerLocale(): Locale {
  return DEFAULT_LOCALE;
}

export function setLocale(locale: Locale) {
  if (locale === getStoredLocale()) return;
  stored = locale;
  try {
    window.localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // Not remembered across visits, but still switched for this one.
  }
  listeners.forEach((listener) => listener());
}

export function subscribeLocale(listener: () => void): () => void {
  listeners.add(listener);
  // Another tab switched language: follow it.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY || !isLocale(event.newValue)) return;
    stored = event.newValue;
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function getRenderedLocale(): Locale {
  return rendered;
}

export function markRenderedLocale(locale: Locale) {
  rendered = locale;
}
