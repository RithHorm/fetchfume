import type { Lang } from "@/lib/types";
import { en, type MessageKey } from "./en";
import { km } from "./km";

export type { MessageKey } from "./en";
export const messages: Record<Lang, Record<MessageKey, string>> = { en, km };

export type Vars = Record<string, string | number>;

export function format(template: string, vars?: Vars): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (m, key: string) => (key in vars ? String(vars[key]) : m));
}

/** Plain-string translation, for places where markup isn't allowed (placeholders, aria-labels, <option>). */
export function t(lang: Lang, key: MessageKey, vars?: Vars): string {
  return format(messages[lang][key] || messages.en[key], vars);
}
