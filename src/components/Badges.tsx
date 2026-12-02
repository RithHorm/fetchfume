import { BADGE_LABELS } from "@/i18n/labels";
import { isAllSoldOut, isLowStock, isOnSale } from "@/lib/product";
import type { Product } from "@/lib/types";
import { L, T } from "./T";

const base = "caps inline-block px-2 py-1 text-[10px] font-bold leading-none";

/** Automatic badges (Sale, Low stock, Sold out) + manual ones from the Sheet. */
export function Badges({ product, className = "" }: { product: Pick<Product, "sizes" | "badges">; className?: string }) {
  if (isAllSoldOut(product)) {
    return (
      <div className={`flex flex-wrap gap-1 ${className}`}>
        <span className={`${base} bg-neutral-200 text-neutral-600`}><T k="soldOut" /></span>
      </div>
    );
  }
  const sale = isOnSale(product);
  const low = isLowStock(product);
  if (!sale && !low && product.badges.length === 0) return null;
  return (
    <div className={`flex flex-wrap gap-1 ${className}`}>
      {sale ? <span className={`${base} bg-black text-white`}><T k="sale" /></span> : null}
      {low ? <span className={`${base} border border-black bg-white text-black`}><T k="lowStock" /></span> : null}
      {product.badges.map((b) => (
        <span key={b} className={`${base} border border-black bg-white text-black`}>
          <L label={BADGE_LABELS[b]} />
        </span>
      ))}
    </div>
  );
}
