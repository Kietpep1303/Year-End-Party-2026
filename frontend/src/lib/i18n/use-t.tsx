"use client";

import { Fragment, useMemo, type ReactNode } from "react";

import type { Locale } from "./config";
import { useLocale } from "./i18n-provider";
import { translateIn, type MessageKey, type MessageParams } from "./translate";

type RichTags = Record<string, (chunks: ReactNode) => ReactNode>;

export type Translate = {
  (key: MessageKey, params?: MessageParams): string;
  // For a message with markup: "Set <b>{name}</b> inactive?" with { b: (text) => <strong>{text}</strong> }.
  rich: (key: MessageKey, params: MessageParams & RichTags) => ReactNode;
};

const TAG = /<(\w+)>([\s\S]*?)<\/\1>/g;

function makeTranslator(locale: Locale): Translate {
  const rich: Translate["rich"] = (key, params) => {
    const values: MessageParams = {};
    const tags: RichTags = {};
    for (const [name, value] of Object.entries(params)) {
      if (typeof value === "function") tags[name] = value;
      else values[name] = value;
    }
    const text = translateIn(locale, key, values);
    const parts: ReactNode[] = [];
    let last = 0;
    for (const match of text.matchAll(TAG)) {
      parts.push(text.slice(last, match.index));
      const render = tags[match[1]];
      parts.push(render ? render(match[2]) : match[2]);
      last = match.index + match[0].length;
    }
    parts.push(text.slice(last));
    return parts.map((part, index) => <Fragment key={index}>{part}</Fragment>);
  };
  return Object.assign((key: MessageKey, params?: MessageParams) => translateIn(locale, key, params), { rich });
}

// Translator for components. Use it for every string the user sees: t("common.cancel"), t("users.count", { count }).
export function useT(): Translate {
  const { locale } = useLocale();
  return useMemo(() => makeTranslator(locale), [locale]);
}
