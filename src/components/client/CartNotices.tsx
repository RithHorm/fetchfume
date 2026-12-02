"use client";

import { sizeLabel } from "@/i18n/size";
import type { MessageKey } from "@/i18n";
import { MAX_CART_LINES } from "@/lib/pricing";
import { T } from "../T";
import { useCart } from "./cart";

const REASON_KEY: Record<string, MessageKey> = {
  not_found: "removedNotFound",
  size_unavailable: "removedSize",
  sold_out: "removedSoldOut",
  too_many_lines: "removedTooMany",
};

/** Tells the customer what changed in their saved cart (removed/adjusted items). */
export function CartNotices() {
  const { notices, dismissNotices, persistent, ready, products } = useCart();
  const has = notices.removed.length > 0 || notices.adjusted.length > 0;
  return (
    <>
      {ready && !persistent ? (
        <p className="mb-4 border border-neutral-300 p-3 text-xs text-neutral-600"><T k="storageUnavailable" /></p>
      ) : null}
      {has ? (
        <div className="mb-6 border border-black p-4 text-sm" role="status">
          <div className="flex items-start justify-between gap-4">
            <p className="font-bold"><T k="cartChanged" /></p>
            <button type="button" className="press text-xs underline underline-offset-4" onClick={dismissNotices}>
              <T k="dismiss" />
            </button>
          </div>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {notices.removed.map((r) => {
              const ml = products.get(r.id)?.sizes.find((s) => s.size === r.size)?.ml ?? null;
              return (
                <li key={`r-${r.id}-${r.size}`}>
                  <T k={REASON_KEY[r.reason] ?? "removedNotFound"} vars={{ name: r.label, size: sizeLabel(r.size, ml), max: MAX_CART_LINES }} />
                </li>
              );
            })}
            {notices.adjusted.map((a) => (
              <li key={`a-${a.id}-${a.size}`}>
                <T k="qtyAdjusted" vars={{ name: a.label, size: sizeLabel(a.size, null), qty: a.to }} />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </>
  );
}
