import { formatUSD } from "@/lib/format";
import { priceRows } from "@/lib/product";
import type { Product } from "@/lib/types";
import { Bi, T } from "./T";

/** Khmer variant of the compact label: "BOX" becomes "ប្រអប់"; ml stays as is. */
function kmLabel(label: string): string {
  return label.replace(/^BOX/, "ប្រអប់");
}

/**
 * Compact price table for EVERY offered size (10ML $4 · 20ML $7 · 30ML $10 · BOX 100ML $28).
 * Sale: old price struck through. Sold-out size: whole row struck through in grey.
 * `size="lg"` is used on the product page.
 */
export function PriceTable({
  product,
  size = "sm",
  className = "",
}: {
  product: Pick<Product, "sizes">;
  size?: "sm" | "lg";
  className?: string;
}) {
  const rows = priceRows(product);
  const lg = size === "lg";
  return (
    <dl className={`divide-y divide-black border-y-2 border-black ${className}`}>
      {rows.map((r) => (
        <div
          key={r.size}
          className={`flex flex-wrap items-baseline justify-between gap-x-2 ${lg ? "py-3" : "py-1.5"} ${r.soldOut ? "sold" : ""}`}
        >
          <dt className={`mono font-bold uppercase ${lg ? "text-sm" : "text-[11px]"}`}>
            <Bi en={r.label} km={kmLabel(r.label)} />
            {r.soldOut ? (
              <span className="sr-only">
                {" "}
                (<T k="soldOut" />)
              </span>
            ) : null}
          </dt>
          <dd className="flex items-baseline gap-1.5 tabular-nums">
            {r.regular !== null && !r.soldOut ? (
              <s className={`mono decoration-2 ${lg ? "text-base" : "text-[13px]"}`}>
                <span className="sr-only"><T k="wasPrice" vars={{ price: formatUSD(r.regular) }} /> </span>
                <span aria-hidden>{formatUSD(r.regular)}</span>
              </s>
            ) : null}
            <span className={`heavy ${lg ? "text-3xl" : "text-[15px]"}`}>{formatUSD(r.price)}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
