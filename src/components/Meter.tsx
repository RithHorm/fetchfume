import type { MessageKey } from "@/i18n";
import { T } from "./T";

/** Thick 5-block bar for longevity / projection (value 1–5). */
export function Meter({ label, value, kind }: { label: MessageKey; value: number; kind: "longevity" | "projection" }) {
  const levelKey = `${kind}${value}` as MessageKey;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <span id={`meter-${kind}`} className="text-sm font-extrabold uppercase"><T k={label} /></span>
        <span id={`meter-${kind}-value`} className="mono text-xs font-bold uppercase"><T k={levelKey} /> · {value}/5</span>
      </div>
      <div
        className="mt-2 grid grid-cols-5 border-2 border-black"
        role="meter"
        aria-valuemin={1}
        aria-valuemax={5}
        aria-valuenow={value}
        aria-labelledby={`meter-${kind}`}
        aria-describedby={`meter-${kind}-value`}
      >
        {[1, 2, 3, 4, 5].map((i) => (
          <span key={i} className={`h-5 ${i > 1 ? "border-l-2 border-black" : ""} ${i <= value ? "bg-black" : "bg-white"}`} />
        ))}
      </div>
    </div>
  );
}
