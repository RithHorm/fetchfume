import { BADGE_LABELS } from "@/i18n/labels";
import { isAllSoldOut, isLowStock, isOnSale } from "@/lib/product";
import type { Product } from "@/lib/types";
import { L, T } from "./T";

const base = "mono inline-block px-2 py-1 text-[10px] font-bold uppercase leading-none";
const solid = `${base} bg-black text-white`;
const outline = `${base} border-r-2 border-b-2 border-black bg-white text-black`;

/** Automatic badges (Sale, Low stock, Sold out) + manual ones from the Sheet. Stacked flush in a corner. */
export function Badges({ product, className = "" }: { product: Pick<Product, "sizes" | "badges">; className?: string }) {
  if (isAllSoldOut(product)) {
    return (
      <div className={`flex flex-col items-start ${className}`}>
        <span className={`${base} bg-[var(--muted-bg)] text-black`}><T k="soldOut" /></span>
      </div>
    );
  }
  const sale = isOnSale(product);
  const low = isLowStock(product);
  if (!sale && !low && product.badges.length === 0) return null;
  return (
    <div className={`flex flex-col items-start ${className}`}>
      {sale ? <span className={solid}><T k="sale" /></span> : null}
      {product.badges.map((b) => (
        <span key={b} className={b === "bestseller" ? solid : outline}>
          <L label={BADGE_LABELS[b]} />
        </span>
      ))}
      {low ? <span className={outline}><T k="lowStock" /></span> : null}
    </div>
  );
}
