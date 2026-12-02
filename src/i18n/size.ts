import type { SizeKey } from "@/lib/types";
import { format, messages } from ".";
import type { Label } from "./labels";

/** "10ml" or "Full box 100ml" in both languages. */
export function sizeLabel(size: SizeKey, ml: number | null): Label {
  if (size !== "full") return { en: `${size}ml`, km: `${size}ml` };
  if (!ml) return { en: messages.en.fullBox, km: messages.km.fullBox };
  return { en: format(messages.en.fullBoxMl, { ml }), km: format(messages.km.fullBoxMl, { ml }) };
}
