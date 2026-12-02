import type { MessageKey } from "@/i18n";
import { T } from "./T";

/** 5-segment bar for longevity / projection (value 1–5). */
export function Meter({ label, value, kind }: { label: MessageKey; value: number; kind: "longevity" | "projection" }) {
  const levelKey = `${kind}${value}` as MessageKey;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4 text-xs">
        <span className="caps font-bold"><T k={label} /></span>
        <span className="text-neutral-600"><T k={levelKey} /></span>
      </div>
      <div className="mt-2 grid grid-cols-5 gap-1" role="meter" aria-valuemin={1} aria-valuemax={5} aria-valuenow={value}>
        {[1, 2, 3, 4, 5].map((i) => (
          <span key={i} className={`h-1.5 ${i <= value ? "bg-black" : "bg-neutral-200"}`} />
        ))}
      </div>
    </div>
  );
}
