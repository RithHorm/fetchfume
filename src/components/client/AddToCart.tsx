"use client";

import Link from "next/link";
import { useState } from "react";
import { sizeLabel } from "@/i18n/size";
import { STOCK_LABELS } from "@/i18n/labels";
import { MAX_CART_LINES, MAX_QTY_PER_LINE } from "@/lib/pricing";
import { effectivePrice, isAvailable } from "@/lib/product";
import type { SizeKey, SizeOption } from "@/lib/types";
import { Price } from "../Price";
import { L, T } from "../T";
import { useCart, type AddResult } from "./cart";
import { useT } from "./lang";

export function AddToCart({ productId, sizes }: { productId: string; sizes: SizeOption[] }) {
  const t = useT();
  const { add } = useCart();
  const firstAvailable = sizes.find(isAvailable)?.size ?? null;
  const [selected, setSelected] = useState<SizeKey | null>(firstAvailable);
  const [qty, setQty] = useState(1);
  const [result, setResult] = useState<AddResult | null>(null);

  const allSoldOut = firstAvailable === null;
  const current = sizes.find((s) => s.size === selected);

  return (
    <div>
      <fieldset>
        <legend className="caps mb-3 text-[11px] font-bold"><T k="size" /></legend>
        <div className="grid grid-cols-2 gap-2">
          {sizes.map((s) => {
            const disabled = !isAvailable(s);
            const on = s.size === selected;
            return (
              <label
                key={s.size}
                className={`press relative flex cursor-pointer flex-col gap-1 border p-3 transition-colors ${
                  disabled
                    ? "cursor-not-allowed border-neutral-200 text-neutral-400"
                    : on
                      ? "border-black bg-black text-white"
                      : "border-neutral-300 hover:border-black"
                }`}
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
                <span className="text-sm font-bold"><L label={sizeLabel(s.size, s.ml)} /></span>
                <span className="text-sm">
                  <Price price={effectivePrice(s)} regular={s.salePrice !== null ? s.price : null} strong={false} />
                </span>
                <span className={`text-[11px] ${on && !disabled ? "text-white/80" : disabled ? "" : s.stock === "low" ? "font-bold" : "text-neutral-500"}`}>
                  <L label={STOCK_LABELS[s.stock]} />
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {allSoldOut ? (
        <p className="mt-6 border border-neutral-300 p-4 text-sm text-neutral-600"><T k="allSoldOut" /></p>
      ) : (
        <>
          <div className="mt-6 flex items-center justify-between">
            <span className="caps text-[11px] font-bold"><T k="quantity" /></span>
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
            {current ? <span className="ml-2 font-normal tabular-nums">· <Price price={effectivePrice(current) * qty} strong={false} /></span> : null}
          </button>

          <div aria-live="polite" className="min-h-6">
            {result ? (
              <p className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                <span>
                  {result === "full" ? (
                    <T k="cartFull" vars={{ max: MAX_CART_LINES }} />
                  ) : (
                    <>
                      <T k="added" />
                      {result === "capped" ? <> · <T k="maxQtyReached" vars={{ max: MAX_QTY_PER_LINE }} /></> : null}
                    </>
                  )}
                </span>
                <Link href="/cart" className="font-bold underline underline-offset-4"><T k="viewCart" /></Link>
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
    <div className="flex items-center border border-black">
      <button type="button" className="press flex h-10 w-10 items-center justify-center disabled:text-neutral-300" onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label={labels.dec}>
        −
      </button>
      <span className="w-8 text-center text-sm font-bold tabular-nums" aria-live="polite">{value}</span>
      <button type="button" className="press flex h-10 w-10 items-center justify-center disabled:text-neutral-300" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={labels.inc}>
        +
      </button>
    </div>
  );
}
