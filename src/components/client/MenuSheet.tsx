"use client";

/** Header "Menu" button + full-screen overlay menu (focus-trapped, Esc closes). */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { MessageKey } from "@/i18n";
import type { Lang } from "@/lib/types";
import { T } from "../T";
import { setLang, useLang, useT } from "./lang";

const LINKS: { href: string; k: MessageKey }[] = [
  { href: "/", k: "navShop" },
  { href: "/finder", k: "navFinder" },
  { href: "/#how-to-order", k: "navHowToOrder" },
  { href: "/faq", k: "navFaq" },
  { href: "/about", k: "navAbout" },
];

export function MenuButton() {
  const t = useT();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const buttonRef = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => {
    setOpen(false);
    buttonRef.current?.focus();
  }, []);

  // Close on navigation.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen(true)}
        className="press flex h-10 items-center gap-2 border-2 border-black bg-black px-3 text-xs font-extrabold uppercase tracking-wider text-white"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={t("menu")}
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden>
          <path d="M3 6h18M3 12h18M3 18h18" />
        </svg>
        <span aria-hidden><T k="menu" /></span>
      </button>
      {open ? <MenuOverlay onClose={close} /> : null}
    </>
  );
}

function MenuOverlay({ onClose }: { onClose: () => void }) {
  const t = useT();
  const lang = useLang();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      const items = panelRef.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])");
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const langButton = (value: Lang, label: string, htmlLang: string) => (
    <button
      type="button"
      lang={htmlLang}
      onClick={() => setLang(value)}
      aria-pressed={lang === value}
      className={`press flex-1 border-2 border-black px-4 py-3 text-base font-extrabold ${lang === value ? "bg-black text-white" : "bg-white"}`}
    >
      {label}
    </button>
  );

  return (
    <div
      ref={panelRef}
      className="fade-in fixed inset-0 z-[70] flex flex-col overflow-y-auto bg-white pt-[var(--safe-top)] pb-[var(--safe-bottom)]"
      role="dialog"
      aria-modal="true"
      aria-label={t("menu")}
    >
      <div className="flex h-[var(--header-h)] shrink-0 items-center justify-between border-b-[3px] border-black px-4">
        <span className="mono text-xs font-bold uppercase">— <T k="menu" /></span>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="press flex h-10 w-10 items-center justify-center border-2 border-black"
          aria-label={t("closeMenu")}
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden>
            <path d="M5 5l14 14M19 5 5 19" />
          </svg>
        </button>
      </div>

      <nav className="flex-1">
        <ul>
          {LINKS.map((l, i) => (
            <li key={l.href} className="border-b-2 border-black">
              <Link
                href={l.href}
                onClick={onClose}
                className="group flex items-baseline gap-4 px-4 py-5 active:bg-black active:text-white"
              >
                <span className="mono text-xs font-bold">{String(i + 1).padStart(2, "0")}</span>
                <span className="display text-4xl sm:text-5xl"><T k={l.k} /></span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="border-t-[3px] border-black px-4 py-5">
        <p className="mono mb-3 text-xs font-bold uppercase"><T k="language" /></p>
        <div className="flex gap-3">
          {langButton("en", "English", "en")}
          {langButton("km", "ខ្មែរ", "km")}
        </div>
      </div>
    </div>
  );
}
