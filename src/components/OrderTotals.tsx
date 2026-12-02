import type { ReactNode } from "react";
import { formatUSD } from "@/lib/format";
import type { PricedCart } from "@/lib/pricing";
import { T } from "./T";

/** Subtotal / delivery / total block, shared by the cart and checkout pages. */
export function OrderTotals({ cart }: { cart: PricedCart }) {
  const d = cart.delivery;
  return (
    <dl className="space-y-2 text-sm">
      <Row label={<T k="subtotal" />} value={formatUSD(cart.subtotal)} />
      {d.kind === "phnom_penh" ? (
        <>
          <Row label={<T k="deliveryPhnomPenh" />} value={d.free ? <T k="free" /> : formatUSD(d.fee)} />
          {d.amountToFree !== null ? (
            <p className="border border-black px-3 py-2 text-xs font-bold">
              <T k="addMoreForFree" vars={{ amount: formatUSD(d.amountToFree) }} />
            </p>
          ) : d.free && d.baseFee > 0 ? (
            <p className="text-xs text-neutral-600"><T k="freeDeliveryUnlocked" /></p>
          ) : null}
          <div className="border-t border-black pt-3">
            <Row label={<T k="total" />} value={formatUSD(cart.total)} strong />
          </div>
        </>
      ) : (
        <>
          <Row label={<T k="delivery" />} value={<T k="provinceDeliveryNote" vars={{ amount: formatUSD(d.fromFee) }} />} small />
          <div className="border-t border-black pt-3">
            <Row label={<T k="totalExclDelivery" />} value={formatUSD(cart.total)} strong />
          </div>
        </>
      )}
    </dl>
  );
}

function Row({ label, value, strong, small }: { label: ReactNode; value: ReactNode; strong?: boolean; small?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 ${strong ? "text-base font-extrabold" : ""}`}>
      <dt>{label}</dt>
      <dd className={`text-right tabular-nums ${small ? "max-w-[60%] text-xs text-neutral-600" : ""}`}>{value}</dd>
    </div>
  );
}
