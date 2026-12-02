"use client";

import Link from "next/link";
import { useCart } from "./cart";
import { useT } from "./lang";

export function CartButton() {
  const { count, ready } = useCart();
  const t = useT();
  const shown = ready && count > 0;
  return (
    <Link
      href="/cart"
      className="press flex h-10 items-center gap-2 border-2 border-black px-2.5"
      aria-label={`${t("openCart")}${shown ? ` (${count})` : ""}`}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
        <path d="M5 8h14l-1 13H6L5 8Z" strokeLinejoin="miter" />
        <path d="M9 8V6a3 3 0 0 1 6 0v2" />
      </svg>
      <span className={`mono min-w-[1.25rem] text-center text-xs font-bold ${shown ? "bg-black px-1 text-white" : ""}`} aria-hidden>
        {shown ? (count > 99 ? "99+" : count) : "0"}
      </span>
    </Link>
  );
}
