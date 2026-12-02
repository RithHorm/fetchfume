"use client";

import Link from "next/link";
import { useCart } from "./cart";
import { useT } from "./lang";

export function CartButton() {
  const { count, ready } = useCart();
  const t = useT();
  return (
    <Link
      href="/cart"
      className="press relative flex h-10 w-10 items-center justify-center"
      aria-label={`${t("openCart")}${ready && count ? ` (${count})` : ""}`}
    >
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
        <path d="M5 8h14l-1 13H6L5 8Z" strokeLinejoin="miter" />
        <path d="M9 8V6a3 3 0 0 1 6 0v2" />
      </svg>
      {ready && count > 0 ? (
        <span className="absolute right-0 top-0 flex h-[18px] min-w-[18px] items-center justify-center bg-black px-1 text-[10px] font-bold leading-none text-white tabular-nums">
          {count > 99 ? "99+" : count}
        </span>
      ) : null}
    </Link>
  );
}
