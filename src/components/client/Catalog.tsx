"use client";

/**
 * The shop: sticky bar (search + quick-filter chips + Filters bottom sheet) and the product grid.
 * Filter state lives in the URL (?q=, ?tag=sale|bestseller|new|limited, ?type=designer|clone,
 * ?occasion=work,date_night, ?brand=, ?gender=, ?min=, ?max=) so banner links, the hero word
 * and shared links open a filtered view.
 */
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { BADGE_LABELS, GENDER_LABELS, OCCASION_LABELS } from "@/i18n/labels";
import type { MessageKey } from "@/i18n";
import {
  applyChip, applyFilters, chipKey, countActive, countSheetFilters, EMPTY_FILTERS, filtersToQuery,
  isChipOn, parseFilters, SHOP_CHIPS, type Chip, type Filters,
} from "@/lib/filters";
import { GENDERS } from "@/lib/types";
import { ProductCard, type CardProduct } from "../ProductCard";
import { L, T } from "../T";
import { useT } from "./lang";

export function Catalog({ products }: { products: CardProduct[] }) {
  const params = useSearchParams();
  const pathname = usePathname();
  const filters = useMemo(() => parseFilters(params), [params]);
  const onChange = (next: Filters) => {
    // Native history API: Next.js keeps useSearchParams in sync without a server round-trip.
    window.history.replaceState(null, "", `${pathname}${filtersToQuery(next)}${window.location.hash}`);
  };
  return <CatalogView products={products} filters={filters} onChange={onChange} />;
}

/** Server-rendered fallback (before the URL is read): the full, unfiltered grid. */
export function CatalogStatic({ products }: { products: CardProduct[] }) {
  return <CatalogView products={products} filters={EMPTY_FILTERS} />;
}

const TYPE_CHIP_KEYS: Record<"designer" | "clone", MessageKey> = { designer: "chipDesigner", clone: "chipClone" };

function ChipLabel({ chip }: { chip: Chip }) {
  switch (chip.kind) {
    case "all":
      return <T k="all" />;
    case "tag":
      if (chip.tag === "sale") return <T k="sale" />;
      if (chip.tag === "bestseller") return <T k="chipBestSellers" />;
      if (chip.tag === "new") return <T k="chipNew" />;
      return <L label={BADGE_LABELS[chip.tag]} />;
    case "type":
      return <T k={TYPE_CHIP_KEYS[chip.type]} />;
    case "occasion":
      return <L label={OCCASION_LABELS[chip.occasion]} />;
  }
}

function CatalogView({
  products,
  filters,
  onChange,
}: {
  products: CardProduct[];
  filters: Filters;
  onChange?: (f: Filters) => void;
}) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const results = useMemo(() => applyFilters(products, filters), [products, filters]);
  const brands = useMemo(
    () => [...new Set(products.map((p) => p.brand).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [products],
  );
  const set = (next: Filters) => onChange?.(next);
  const sheetCount = countSheetFilters(filters);
  const anyActive = countActive(filters) > 0 || filters.q !== "";

  return (
    <>
      <ShopBar
        filters={filters}
        sheetCount={sheetCount}
        onChip={(chip) => set(applyChip(filters, chip))}
        onSearch={(q) => set({ ...filters, q })}
        onOpenSheet={() => setSheetOpen(true)}
      />

      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <span className="mono text-xs font-bold uppercase" aria-live="polite">
          <T k="resultsCount" vars={{ count: String(results.length).padStart(2, "0") }} />
        </span>
        {anyActive ? (
          <button type="button" className="press mono text-xs font-bold uppercase underline underline-offset-4" onClick={() => set(EMPTY_FILTERS)}>
            <T k="clearAll" />
          </button>
        ) : null}
      </div>

      <div className="mx-auto max-w-7xl px-4 pb-6 sm:px-6">
        {results.length === 0 ? (
          <div className="brut-box px-4 py-16 text-center">
            <p className="display text-4xl"><T k="noResults" /></p>
            <p className="mt-3 text-sm"><T k="noResultsHint" /></p>
            <button type="button" className="btn mt-6" onClick={() => set(EMPTY_FILTERS)}><T k="clearAll" /></button>
          </div>
        ) : (
          <ul className="grid-lines grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
            {results.map((p, i) => (
              <li key={p.id}>
                <ProductCard product={p} priority={i < 2} />
              </li>
            ))}
          </ul>
        )}
        <Link href="/finder" className="btn-outline mt-8 w-full justify-between text-left">
          <T k="finderCta" />
          <span aria-hidden>→</span>
        </Link>
      </div>

      {sheetOpen ? (
        <FilterSheet
          filters={filters}
          brands={brands}
          resultCount={results.length}
          onChange={set}
          onClose={() => setSheetOpen(false)}
        />
      ) : null}
    </>
  );
}

// ---------------------------------------------------------------- sticky bar

function ShopBar({
  filters,
  sheetCount,
  onChip,
  onSearch,
  onOpenSheet,
}: {
  filters: Filters;
  sheetCount: number;
  onChip: (chip: Chip) => void;
  onSearch: (q: string) => void;
  onOpenSheet: () => void;
}) {
  const t = useT();
  const [searchOpen, setSearchOpen] = useState(filters.q !== "");
  const showSearch = searchOpen || filters.q !== "";

  return (
    <div className="sticky top-[calc(var(--safe-top)+var(--header-h))] z-30 border-b-[3px] border-black bg-white">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 pl-4 sm:pl-6">
        {showSearch ? (
          <SearchInput
            value={filters.q}
            onCommit={onSearch}
            onClose={() => {
              onSearch("");
              setSearchOpen(false);
            }}
          />
        ) : (
          <>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="press flex h-9 w-9 shrink-0 items-center justify-center border-2 border-black"
              aria-label={t("openSearch")}
            >
              <SearchIcon />
            </button>
            <div className="no-scrollbar flex min-w-0 flex-1 gap-2 overflow-x-auto py-2 pr-2" role="group" aria-label={t("filters")}>
              {SHOP_CHIPS.map((chip) => (
                <button
                  key={chipKey(chip)}
                  type="button"
                  className="chip press"
                  aria-pressed={isChipOn(filters, chip)}
                  onClick={() => onChip(chip)}
                >
                  <ChipLabel chip={chip} />
                </button>
              ))}
            </div>
          </>
        )}
        <button
          type="button"
          onClick={onOpenSheet}
          className={`press flex h-14 shrink-0 items-center gap-2 border-l-[3px] border-black px-4 text-xs font-extrabold uppercase ${sheetCount ? "bg-black text-white" : "bg-white"}`}
          aria-haspopup="dialog"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
            <path d="M4 6h16M7 12h10M10 18h4" />
          </svg>
          <T k="filters" />
          {sheetCount ? <span className="mono">({sheetCount})</span> : null}
        </button>
      </div>
    </div>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.75" aria-hidden>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 5 5" />
    </svg>
  );
}

function SearchInput({ value, onCommit, onClose }: { value: string; onCommit: (q: string) => void; onClose: () => void }) {
  const t = useT();
  const [text, setText] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setText(value);
  }, [value]);

  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true });
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  return (
    <form role="search" className="flex min-w-0 flex-1 items-center gap-2 pr-2" onSubmit={(e) => { e.preventDefault(); onCommit(text); inputRef.current?.blur(); }}>
      <label className="flex h-9 min-w-0 flex-1 items-center gap-2 border-2 border-black px-2">
        <SearchIcon />
        <span className="sr-only">{t("search")}</span>
        <input
          ref={inputRef}
          type="search"
          value={text}
          maxLength={80}
          placeholder={t("searchPlaceholder")}
          enterKeyHint="search"
          autoComplete="off"
          className="w-full min-w-0 bg-transparent text-base outline-none placeholder:text-[var(--muted)]"
          onChange={(e) => {
            const v = e.target.value;
            setText(v);
            if (timer.current) clearTimeout(timer.current);
            timer.current = setTimeout(() => onCommit(v), 250);
          }}
        />
      </label>
      <button type="button" onClick={onClose} className="press flex h-9 w-9 shrink-0 items-center justify-center border-2 border-black" aria-label={t("closeSearch")}>
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden>
          <path d="M5 5l14 14M19 5 5 19" />
        </svg>
      </button>
    </form>
  );
}

// ---------------------------------------------------------------- bottom sheet

function FilterSheet({
  filters, brands, resultCount, onChange, onClose,
}: {
  filters: Filters;
  brands: string[];
  resultCount: number;
  onChange: (f: Filters) => void;
  onClose: () => void;
}) {
  const t = useT();
  const closeRef = useRef<HTMLButtonElement>(null);
  // The price inputs are uncontrolled (so typing "1." isn't fought); remount them on "Clear all".
  const [resetKey, setResetKey] = useState(0);
  const set = (patch: Partial<Filters>) => onChange({ ...filters, ...patch });

  useEffect(() => {
    closeRef.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const priceValue = (n: number | null) => (n === null ? "" : String(n));
  const parsePrice = (v: string) => {
    if (v.trim() === "") return null;
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? n : null;
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center" role="dialog" aria-modal="true" aria-labelledby="filters-title">
      <button type="button" className="fade-in absolute inset-0 bg-black/50" aria-label={t("close")} tabIndex={-1} onClick={onClose} />
      <div className="sheet-up relative flex max-h-[88dvh] w-full max-w-2xl flex-col border-x-[3px] border-t-[3px] border-black bg-white">
        <div className="flex items-center justify-between border-b-[3px] border-black px-4 py-3">
          <h2 id="filters-title" className="display text-3xl"><T k="filters" /></h2>
          <button ref={closeRef} type="button" onClick={onClose} className="press flex h-10 w-10 items-center justify-center border-2 border-black" aria-label={t("close")}>
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden>
              <path d="M5 5l14 14M19 5 5 19" />
            </svg>
          </button>
        </div>

        <div className="flex-1 space-y-7 overflow-y-auto px-4 py-6">
          {brands.length > 0 ? (
            <FilterGroup number="01" title={<T k="brand" />}>
              <select
                className="field w-full"
                value={filters.brand ?? ""}
                onChange={(e) => set({ brand: e.target.value || null })}
                aria-label={t("brand")}
              >
                <option value="">{t("allBrands")}</option>
                {brands.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </FilterGroup>
          ) : null}

          <FilterGroup number="02" title={<T k="gender" />}>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="chip press" aria-pressed={filters.gender === null} onClick={() => set({ gender: null })}><T k="all" /></button>
              {GENDERS.map((g) => (
                <button key={g} type="button" className="chip press" aria-pressed={filters.gender === g} onClick={() => set({ gender: g })}>
                  <L label={GENDER_LABELS[g]} />
                </button>
              ))}
            </div>
          </FilterGroup>

          <FilterGroup number="03" title={<T k="price" />}>
            <div key={resetKey} className="grid w-full grid-cols-2 gap-3">
              <label className="text-xs">
                <span className="mono mb-1 block font-bold uppercase"><T k="priceMin" /></span>
                <input
                  type="number" inputMode="decimal" min={0} step="0.5" className="field w-full"
                  defaultValue={priceValue(filters.min)}
                  onChange={(e) => set({ min: parsePrice(e.target.value) })}
                />
              </label>
              <label className="text-xs">
                <span className="mono mb-1 block font-bold uppercase"><T k="priceMax" /></span>
                <input
                  type="number" inputMode="decimal" min={0} step="0.5" className="field w-full"
                  defaultValue={priceValue(filters.max)}
                  onChange={(e) => set({ max: parsePrice(e.target.value) })}
                />
              </label>
            </div>
          </FilterGroup>
        </div>

        <div className="safe-bottom grid grid-cols-2 gap-3 border-t-[3px] border-black px-4 pt-3">
          <button type="button" className="btn-outline" onClick={() => {
              onChange({ ...filters, brand: null, gender: null, min: null, max: null });
              setResetKey((k) => k + 1);
            }}>
            <T k="clearAll" />
          </button>
          <button type="button" className="btn" onClick={onClose}>
            <T k="showResults" vars={{ count: resultCount }} />
          </button>
        </div>
      </div>
    </div>
  );
}

function FilterGroup({ number, title, children }: { number: string; title: ReactNode; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-3 flex items-baseline gap-2">
        <span className="mono text-[11px] font-bold">{number} /</span>
        <span className="text-sm font-extrabold uppercase">{title}</span>
      </legend>
      {children}
    </fieldset>
  );
}
