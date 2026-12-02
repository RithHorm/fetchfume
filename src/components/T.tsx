/**
 * Bilingual text without a flash of the wrong language.
 * Both languages are rendered; CSS shows the one matching <html data-lang>.
 * No hooks, so it works in Server and Client Components alike.
 * All text is rendered as plain React text (never as HTML).
 */
import type { ReactNode } from "react";
import { format, messages, type MessageKey } from "@/i18n";
import type { Label } from "@/i18n/labels";

type VarValue = string | number | Label;
type BiVars = Record<string, VarValue>;

function resolve(vars: BiVars | undefined, lang: "en" | "km") {
  if (!vars) return undefined;
  const out: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(vars)) {
    out[k] = typeof v === "object" ? v[lang] || v.en : v;
  }
  return out;
}

export function T({ k, vars }: { k: MessageKey; vars?: BiVars }) {
  return (
    <>
      <span data-l="en" lang="en">{format(messages.en[k], resolve(vars, "en"))}</span>
      <span data-l="km" lang="km">{format(messages.km[k] || messages.en[k], resolve(vars, "km"))}</span>
    </>
  );
}

/** Arbitrary bilingual content. Khmer falls back to English when empty. */
export function Bi({ en, km }: { en: ReactNode; km?: ReactNode }) {
  const kmContent = km === undefined || km === null || km === "" ? en : km;
  return (
    <>
      <span data-l="en" lang="en">{en}</span>
      <span data-l="km" lang="km">{kmContent}</span>
    </>
  );
}

/** Shorthand for a { en, km } label object. */
export function L({ label }: { label: Label }) {
  return <Bi en={label.en} km={label.km} />;
}
