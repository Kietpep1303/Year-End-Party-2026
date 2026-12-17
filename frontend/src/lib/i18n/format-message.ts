// A small ICU-style message formatter, enough for this app's strings:
//   "Hello {name}"                                    -> value of `name`
//   "{count, plural, =0 {None} one {# asset} other {# assets}}" -> plural forms, `#` is the formatted count
// Plural categories come from Intl.PluralRules, so Vietnamese (always "other") needs only an `other` case.

export type MessageValue = string | number | null | undefined;
export type MessageParams = Record<string, MessageValue>;

export function formatMessage(message: string, params: MessageParams | undefined, intlLocale: string): string {
  if (!message.includes("{")) return message;
  let out = "";
  let index = 0;
  while (index < message.length) {
    const open = message.indexOf("{", index);
    if (open === -1) {
      out += message.slice(index);
      break;
    }
    out += message.slice(index, open);
    const close = matchingBrace(message, open);
    if (close === -1) {
      out += message.slice(open);
      break;
    }
    out += formatArgument(message.slice(open + 1, close), params, intlLocale);
    index = close + 1;
  }
  return out;
}

function matchingBrace(text: string, open: number): number {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === "{") depth++;
    else if (text[i] === "}" && --depth === 0) return i;
  }
  return -1;
}

function formatArgument(body: string, params: MessageParams | undefined, intlLocale: string): string {
  const firstComma = body.indexOf(",");
  if (firstComma === -1) {
    const value = params?.[body.trim()];
    if (value === undefined || value === null) return "";
    return typeof value === "number" ? value.toLocaleString(intlLocale) : value;
  }

  const name = body.slice(0, firstComma).trim();
  const rest = body.slice(firstComma + 1);
  const secondComma = rest.indexOf(",");
  const kind = rest.slice(0, secondComma).trim();
  const cases = parseCases(rest.slice(secondComma + 1));
  const raw = params?.[name];

  if (kind === "plural") {
    const count = Number(raw ?? 0);
    const body =
      cases[`=${count}`] ?? cases[new Intl.PluralRules(intlLocale).select(count)] ?? cases.other ?? "";
    return formatMessage(body.replace(/#/g, count.toLocaleString(intlLocale)), params, intlLocale);
  }
  // select: pick the case named by the value.
  return formatMessage(cases[String(raw)] ?? cases.other ?? "", params, intlLocale);
}

// "=0 {None} one {# item} other {# items}" -> { "=0": "None", one: "# item", other: "# items" }
function parseCases(text: string): Record<string, string> {
  const cases: Record<string, string> = {};
  let index = 0;
  while (index < text.length) {
    const open = text.indexOf("{", index);
    if (open === -1) break;
    const selector = text.slice(index, open).trim();
    const close = matchingBrace(text, open);
    if (close === -1) break;
    cases[selector] = text.slice(open + 1, close);
    index = close + 1;
  }
  return cases;
}
