"use client";

import Link from "next/link";
import { useState } from "react";
import { sizeLabel } from "@/i18n/size";
import { STOCK_LABELS } from "@/i18n/labels";
import { formatUSD } from "@/lib/format";
import { MAX_CART_LINES, MAX_QTY_PER_LINE } from "@/lib/pricing";
import { compactSizeLabel, effectivePrice, isAvailable, priceRows } from "@/lib/product";
import type { SizeKey, SizeOption } from "@/lib/types";
import { L, T } from "../T";
import { useCart, type AddResult } from "./cart";
import { useT } from "./lang";

/**
 * Huge price of the selected size + a tile for EVERY size (decants and the full box),
 * quantity and Add to cart.
 */
export function AddToCart({ productId, sizes }: { productId: string; sizes: SizeOption[] }) {
  const t = useT();
  const { add } = useCart();
  const ordered = priceRows({ sizes }).map((r) => sizes.find((s) => s.size === r.size)!);
  const firstAvailable = ordered.find(isAvailable)?.size ?? null;
  const [selected, setSelected] = useState<SizeKey | null>(firstAvailable);
  const [qty, setQty] = useState(1);
  const [result, setResult] = useState<AddResult | null>(null);

  const allSoldOut = firstAvailable === null;
  const current = ordered.find((s) => s.size === selected) ?? ordered[0];

  return (
    <div>
      {current ? (
        <div className={`flex flex-wrap items-end gap-x-4 gap-y-1 ${allSoldOut ? "text-[var(--muted)]" : ""}`}>
          <span className="heavy text-7xl leading-[0.85] tabular-nums sm:text-8xl">{formatUSD(effectivePrice(current))}</span>
          <span className="flex flex-col pb-1">
            {current.salePrice !== null ? (
              <s className="mono text-lg decoration-2">
                <span className="sr-only"><T k="wasPrice" vars={{ price: formatUSD(current.price) }} /> </span>
                <span aria-hidden>{formatUSD(current.price)}</span>
              </s>
            ) : null}
            <span className="mono text-sm font-bold">{compactSizeLabel(current.size, current.ml)}</span>
          </span>
        </div>
      ) : null}

      <fieldset className="mt-8">
        <legend className="mono mb-3 text-xs font-bold uppercase"><T k="size" /> · {ordered.length}</legend>
        <div className="grid grid-cols-2 gap-3">
          {ordered.map((s) => {
            const disabled = !isAvailable(s);
            const on = s.size === selected && !disabled;
            return (
              <label
                key={s.size}
                className={`relative flex cursor-pointer flex-col gap-1 border-2 p-3 transition-[transform,box-shadow] duration-100 ${
                  disabled
                    ? "cursor-not-allowed border-[var(--muted)] bg-[var(--muted-bg)] text-[var(--muted)]"
                    : on
                      ? "translate-x-[3px] translate-y-[3px] border-black bg-black text-white"
                      : "border-black bg-white shadow-[3px_3px_0_#000] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
                } has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-black`}
              >
                <input
                  type="radio"
                  name="size"
                  value={s.size}
                  className="sr-only"
                  checked={on}
                  disabled={disabled}
                  onChange={() => {
                    setSelected(s.size);
                    setResult(null);
                  }}
                />
                <span className={`mono text-xs font-bold uppercase ${disabled ? "line-through" : ""}`}>
                  <L label={sizeLabel(s.size, s.ml)} />
                </span>
                <span className="flex items-baseline gap-2">
                  <span className={`heavy text-2xl tabular-nums ${disabled ? "line-through" : ""}`}>{formatUSD(effectivePrice(s))}</span>
                  {s.salePrice !== null && !disabled ? (
                    <s className="mono text-[13px] decoration-2" aria-hidden>{formatUSD(s.price)}</s>
                  ) : null}
                </span>
                <span className={`mono text-[11px] uppercase ${s.stock === "low" && !disabled ? "font-bold" : ""}`}>
                  <L label={STOCK_LABELS[s.stock]} />
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {allSoldOut ? (
        <p className="mt-6 border-2 border-[var(--muted)] p-4 text-sm font-bold text-[var(--muted)]"><T k="allSoldOut" /></p>
      ) : (
        <>
          <div className="mt-6 flex items-center justify-between">
            <span className="mono text-xs font-bold uppercase"><T k="quantity" /></span>
            <QtyStepper value={qty} onChange={(q) => { setQty(q); setResult(null); }} labels={{ dec: t("decrease"), inc: t("increase") }} />
          </div>

          <button
            type="button"
            className="btn mt-6 w-full"
            disabled={!current || !isAvailable(current)}
            onClick={() => {
              if (!current) return;
              setResult(add(productId, current.size, qty));
            }}
          >
            <T k="addToCart" />
            {current ? <span className="mono font-bold tabular-nums">· {formatUSD(effectivePrice(current) * qty)}</span> : null}
          </button>

          <div aria-live="polite" className="min-h-6">
            {result ? (
              <p className="mt-4 flex flex-wrap items-center justify-between gap-2 border-2 border-black p-3 text-sm font-bold">
                <span>
                  {result === "full" ? (
                    <T k="cartFull" vars={{ max: MAX_CART_LINES }} />
                  ) : (
                    <>
                      ✓ <T k="added" />
                      {result === "capped" ? <> · <T k="maxQtyReached" vars={{ max: MAX_QTY_PER_LINE }} /></> : null}
                    </>
                  )}
                </span>
                <Link href="/cart" className="uppercase underline underline-offset-4"><T k="viewCart" /> →</Link>
              </p>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}

export function QtyStepper({
  value,
  onChange,
  labels,
  max = MAX_QTY_PER_LINE,
}: {
  value: number;
  onChange: (n: number) => void;
  labels: { dec: string; inc: string };
  max?: number;
}) {
  return (
    <div className="flex items-center border-2 border-black">
      <button type="button" className="press flex h-10 w-10 items-center justify-center text-lg font-extrabold disabled:text-[var(--muted)]" onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label={labels.dec}>
        −
      </button>
      <span className="mono w-9 border-x-2 border-black text-center text-sm font-bold leading-10 tabular-nums" aria-live="polite">{value}</span>
      <button type="button" className="press flex h-10 w-10 items-center justify-center text-lg font-extrabold disabled:text-[var(--muted)]" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={labels.inc}>
        +
      </button>
    </div>
  );
}
