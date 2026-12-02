"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { sizeLabel } from "@/i18n/size";
import { formatUSD } from "@/lib/format";
import type { PricedLine } from "@/lib/pricing";
import { OrderTotals } from "../OrderTotals";
import { Price } from "../Price";
import { ProductImage } from "../ProductImage";
import { L, T } from "../T";
import { QtyStepper } from "./AddToCart";
import { useCart } from "./cart";
import { CartNotices } from "./CartNotices";
import { useT } from "./lang";
import { useMainButton } from "./telegram";

export function CartView() {
  const router = useRouter();
  const t = useT();
  const { ready, price, settings } = useCart();
  const cart = price("phnom_penh");
  const empty = cart.lines.length === 0;
  const tgButton = useMainButton(t("checkout"), () => router.push("/checkout"), { visible: ready && !empty });

  if (!ready) {
    return <p className="py-20 text-center text-sm text-neutral-500"><T k="loading" /></p>;
  }

  return (
    <div>
      <CartNotices />
      {empty ? (
        <div className="py-16 text-center">
          <p className="text-xl font-extrabold"><T k="emptyCart" /></p>
          <p className="mt-2 text-sm text-neutral-500"><T k="emptyCartHint" /></p>
          <Link href="/" className="btn mt-8"><T k="continueShopping" /></Link>
        </div>
      ) : (
        <div className="grid gap-10 md:grid-cols-[1fr_340px]">
          <ul className="divide-y divide-neutral-200 border-y border-black">
            {cart.lines.map((line) => (
              <CartLineRow key={`${line.id}-${line.size}`} line={line} />
            ))}
          </ul>
          <aside className="md:sticky md:top-24 md:self-start">
            <OrderTotals cart={cart} />
            <p className="mt-4 text-xs text-neutral-500">
              <T k="provinceCartNote" vars={{ amount: formatUSD(settings.deliveryFeeProvinceFrom) }} />
            </p>
            {!tgButton ? (
              <Link href="/checkout" className="btn mt-6 w-full"><T k="checkout" /></Link>
            ) : null}
            <Link href="/" className="mt-4 block text-center text-sm underline underline-offset-4"><T k="continueShopping" /></Link>
          </aside>
        </div>
      )}
    </div>
  );
}

function CartLineRow({ line }: { line: PricedLine }) {
  const { setQty, remove } = useCart();
  const t = useT();
  return (
    <li className="flex gap-4 py-5">
      <Link href={`/product/${line.id}`} className="relative aspect-[4/5] w-20 shrink-0 overflow-hidden bg-neutral-100">
        <ProductImage photo={line.photo} alt={line.name} sizes="80px" showLabel={false} />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {line.brand ? <p className="caps truncate text-[10px] font-bold text-neutral-500">{line.brand}</p> : null}
            <Link href={`/product/${line.id}`} className="line-clamp-2 text-sm font-bold">{line.name}</Link>
            <p className="mt-1 text-xs text-neutral-600">
              <L label={sizeLabel(line.size, line.ml)} />
              {" · "}
              <Price price={line.unitPrice} regular={line.onSale ? line.regularPrice : null} strong={false} />
              {line.lowStock ? <> · <span className="font-bold"><T k="lowStock" /></span></> : null}
            </p>
          </div>
          <p className="shrink-0 text-sm font-bold tabular-nums">{formatUSD(line.lineTotal)}</p>
        </div>
        <div className="mt-auto flex items-center justify-between pt-3">
          <QtyStepper value={line.qty} onChange={(q) => setQty(line.id, line.size, q)} labels={{ dec: t("decrease"), inc: t("increase") }} />
          <button type="button" className="press text-xs underline underline-offset-4" onClick={() => remove(line.id, line.size)}>
            <T k="remove" />
          </button>
        </div>
      </div>
    </li>
  );
}
