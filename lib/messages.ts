// File 28 — lib/messages.ts
// What it does: the screen texts. Every sentence on the screens lives in messages/en.json; a screen asks for one with
// t("loginTitle"). It replaces the old next-intl library with a few lines (the app is English only), and works in both
// server and browser components. {name} style placeholders are filled from the second argument.

import messages from "@/messages/en.json";

type Namespace = keyof typeof messages;
type Values = Record<string, string | number>;

/** Returns a function that finds a text by key inside one group of messages, for example "auth". */
function translator(namespace: Namespace) {
  const group = messages[namespace] as Record<string, string>;
  return (key: string, values?: Values): string => {
    const text = group[key] ?? key; // a missing key shows the key itself, so it is easy to spot
    return values ? text.replace(/\{(\w+)\}/g, (_, name) => String(values[name] ?? `{${name}}`)) : text;
  };
}

/** For browser components: const t = useTranslations("auth"). */
export function useTranslations(namespace: Namespace) {
  return translator(namespace);
}

/** For server components: const t = await getTranslations("auth"). */
export async function getTranslations(namespace: Namespace) {
  return translator(namespace);
}
