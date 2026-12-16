// The screen texts.

import messages from "@/messages/en.json";

type Namespace = keyof typeof messages;
type Values = Record<string, string | number>;

function translator(namespace: Namespace) {
  const group = messages[namespace] as Record<string, string>;
  return (key: string, values?: Values): string => {
    const text = group[key] ?? key;
    return values ? text.replace(/\{(\w+)\}/g, (_, name) => String(values[name] ?? `{${name}}`)) : text;
  };
}

export function useTranslations(namespace: Namespace) {
  return translator(namespace);
}

export async function getTranslations(namespace: Namespace) {
  return translator(namespace);
}
