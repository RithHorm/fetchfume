"use client";

/**
 * Homepage hero, ~70vh on mobile so the shop peeks below.
 * - Promo hero: an active Sheet "hero" banner whose dates include today (Phnom Penh).
 * - Default hero otherwise (and automatically again after the promo ends):
 *   giant "FIND YOUR SCENT FOR ___" with a cycling, tappable occasion word,
 *   a swipeable best-seller rail, and an outline scent-notes ticker behind it.
 * Lightweight: CSS transforms + one interval. Reduced motion: static word, static ticker.
 */
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { HERO_EYEBROW, HERO_WORDS } from "@/content/home";
import { formatUSD } from "@/lib/format";
import { pickBanners } from "@/lib/banner-pick";
import { isSafeImageFilename, safeInternalLink } from "@/lib/safe";
import type { Banner } from "@/lib/types";
import { ProductImage } from "../ProductImage";
import { Bi, L, T } from "../T";
import { Ticker } from "../Ticker";
import { useToday } from "../client/Banners";
import { useLang, useT } from "../client/lang";
import { useReducedMotion } from "../client/motion";

export interface RailItem {
  id: string;
  name: string;
  brand: string;
  photo: string | null;
  price: number;
  /** Compact size label for the shown price, e.g. "10ML" or "BOX 100ML". */
  label: string;
}

export function Hero({
  banners,
  serverToday,
  rail,
  notes,
}: {
  banners: Banner[];
  serverToday: string;
  rail: RailItem[];
  notes: string[];
}) {
  const today = useToday(serverToday);
  const { hero } = pickBanners(banners, today);
  return hero ? <PromoHero banner={hero} notes={notes} /> : <DefaultHero rail={rail} notes={notes} />;
}

// overflow-x-clip (not hidden): clips the wide ticker sideways but never Khmer vowels vertically.
const heroFrame = "relative flex min-h-[70svh] flex-col overflow-x-clip border-b-[3px] border-black md:min-h-[78svh]";

function NotesBackdrop({ notes }: { notes: string[] }) {
  if (notes.length === 0) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 select-none" aria-hidden="true">
      <Ticker
        ariaHidden
        items={notes}
        duration={60}
        separator="·"
        className="display outline-text text-[26vw] leading-none md:text-[14rem]"
      />
    </div>
  );
}

// ---------------------------------------------------------------- default hero

function DefaultHero({ rail, notes }: { rail: RailItem[]; notes: string[] }) {
  return (
    <section className={heroFrame} aria-labelledby="hero-title">
      <div className="mx-auto w-full max-w-7xl px-4 pt-5 sm:px-6 sm:pt-10">
        <p className="mono text-[11px] font-bold uppercase">— <L label={HERO_EYEBROW} /></p>
        <h1 id="hero-title" className="display mt-3 text-[12.5vw] sm:text-[9vw] lg:text-[8.5rem]">
          <T k="heroFindFor" /> <CyclingWord />
        </h1>
      </div>
      <div className="relative mt-auto pb-5 pt-6">
        <NotesBackdrop notes={notes} />
        <BestSellerRail items={rail} />
      </div>
    </section>
  );
}

const CYCLE_MS = 2200;

function CyclingWord() {
  const reduced = useReducedMotion();
  const lang = useLang();
  const t = useT();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (reduced) {
      setIndex(0);
      return;
    }
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") setIndex((i) => (i + 1) % HERO_WORDS.length);
    }, CYCLE_MS);
    return () => window.clearInterval(id);
  }, [reduced]);

  const active = HERO_WORDS[index] ?? HERO_WORDS[0]!;
  const label = active.label[lang] || active.label.en;

  // All words sit in the same grid cell (invisible ones reserve space), so the heading never
  // jumps when a longer word like "SPECIAL NIGHTS" comes up. No aria-live: screen readers only
  // hear the current link label, not every change.
  return (
    <span className="mt-1 grid max-w-full">
      {HERO_WORDS.map((w, i) =>
        i === index ? null : (
          <span key={w.occasion} className="invisible [grid-area:1/1]" aria-hidden="true">
            <span className="inline-block px-2"><L label={w.label} /></span>
          </span>
        ),
      )}
      <Link
        key={active.occasion}
        href={`/?occasion=${active.occasion}#shop`}
        scroll={false}
        aria-label={t("heroShopFor", { occasion: label })}
        className="word-in self-start justify-self-start [grid-area:1/1]"
        onClick={() => document.getElementById("shop")?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" })}
      >
        <span className="inline-block bg-black px-2 text-white">
          <L label={active.label} />
          <span className="ml-2 align-top text-[0.35em]" aria-hidden="true">↘</span>
        </span>
      </Link>
    </span>
  );
}

/** Swipeable on touch (native scroll-snap); draggable with a mouse. */
function BestSellerRail({ items }: { items: RailItem[] }) {
  const ref = useRef<HTMLUListElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);

  if (items.length === 0) return null;

  const onPointerDown = (e: ReactPointerEvent<HTMLUListElement>) => {
    if (e.pointerType !== "mouse" || !ref.current) return;
    drag.current = { x: e.clientX, left: ref.current.scrollLeft, moved: false };
    ref.current.style.scrollSnapType = "none";
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLUListElement>) => {
    const d = drag.current;
    if (!d || !ref.current) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 5) d.moved = true;
    ref.current.scrollLeft = d.left - dx;
  };
  const endDrag = () => {
    if (ref.current) ref.current.style.scrollSnapType = "";
    // Keep `moved` until the click handler has run, then reset.
    window.setTimeout(() => {
      drag.current = null;
    }, 0);
  };

  return (
    <div className="relative">
      <p className="mono mx-auto flex max-w-7xl items-center justify-between px-4 pb-2 text-[11px] font-bold uppercase sm:px-6">
        <span><T k="bestSellers" /></span>
        <span aria-hidden>← <T k="swipe" /> →</span>
      </p>
      <ul
        ref={ref}
        className="no-scrollbar flex cursor-grab snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain px-4 pb-2 pr-6 active:cursor-grabbing sm:px-6"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerLeave={endDrag}
        onClickCapture={(e) => {
          if (drag.current?.moved) {
            e.preventDefault();
            e.stopPropagation();
          }
        }}
      >
        {items.map((p, i) => (
          <li key={p.id} className="w-[46vw] max-w-[240px] shrink-0 snap-start sm:w-[220px]">
            <Link
              href={`/product/${p.id}`}
              draggable={false}
              className="brut-box press-shadow block bg-white"
            >
              <div className="relative aspect-square border-b-2 border-black">
                <ProductImage photo={p.photo} alt={p.name} sizes="240px" priority={i < 2} showLabel={false} />
              </div>
              <div className="p-2.5">
                <p className="heavy line-clamp-2 text-lg uppercase leading-[0.95]">{p.name}</p>
                <p className="mt-2 flex items-baseline justify-between gap-2">
                  <span className="heavy text-3xl leading-none">{formatUSD(p.price)}</span>
                  <span className="mono text-[10px] font-bold">{p.label}</span>
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------- promo hero

function PromoHero({ banner, notes }: { banner: Banner; notes: string[] }) {
  const link = safeInternalLink(banner.link);
  const image = banner.image && isSafeImageFilename(banner.image) ? banner.image : null;
  const hasSubtitle = banner.subtitle.en || banner.subtitle.km;
  const hasButton = banner.button.en || banner.button.km;
  const until = banner.end ? banner.end.split("-").reverse().slice(0, 2).join(".") : null;

  return (
    <section className={heroFrame} aria-labelledby="hero-title">
      <div className="mx-auto w-full max-w-7xl px-4 pt-5 sm:px-6 sm:pt-10">
        <p className="mono flex justify-between text-[11px] font-bold uppercase">
          <span>— Promo</span>
          {until ? <span>→ {until}</span> : null}
        </p>
        <h1 id="hero-title" className="display mt-3 text-[15vw] sm:text-[10vw] lg:text-[9rem]">
          <Bi en={banner.title.en || banner.title.km} km={banner.title.km} />
        </h1>
        {hasSubtitle ? (
          <p className="mt-4 max-w-xl text-base font-medium leading-relaxed">
            <Bi en={banner.subtitle.en || banner.subtitle.km} km={banner.subtitle.km} />
          </p>
        ) : null}
        {hasButton && link ? (
          <Link href={link} className="btn mt-6">
            <Bi en={banner.button.en || banner.button.km} km={banner.button.km} />
            <span aria-hidden>→</span>
          </Link>
        ) : null}
      </div>
      <div className="relative mt-auto pt-8">
        {image ? (
          <div className="relative mx-4 mb-5 aspect-[16/9] border-[3px] border-black shadow-[6px_6px_0_#000] sm:mx-6 md:aspect-[21/9]">
            <Image src={`/banners/${image}`} alt="" fill priority sizes="100vw" className="object-cover" />
          </div>
        ) : (
          <div className="relative h-40 sm:h-56">
            <NotesBackdrop notes={notes} />
          </div>
        )}
      </div>
    </section>
  );
}
