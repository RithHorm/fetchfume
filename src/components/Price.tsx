import { formatUSD } from "@/lib/format";

/** Price with optional struck-through regular price. */
export function Price({
  price,
  regular,
  className = "",
  strong = true,
}: {
  price: number;
  regular?: number | null;
  className?: string;
  strong?: boolean;
}) {
  return (
    <span className={`inline-flex items-baseline gap-2 tabular-nums ${className}`}>
      <span className={strong ? "font-bold" : ""}>{formatUSD(price)}</span>
      {regular != null && regular > price ? (
        <s className="text-[0.85em] text-neutral-400" aria-label={`was ${formatUSD(regular)}`}>
          {formatUSD(regular)}
        </s>
      ) : null}
    </span>
  );
}
