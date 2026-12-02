"use client";

/**
 * Catalog grid with search + combinable filters. Filter state lives in the URL
 * (?q=, ?tag=sale, ?occasion=work,date_night, ?type=, ?brand=, ?gender=, ?min=, ?max=)
 * so banner links and shared links open a filtered view.
 */
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { GENDER_LABELS, OCCASION_LABELS, TYPE_LABELS, BADGE_LABELS } from "@/i18n/labels";
import { applyFilters, countActive, EMPTY_FILTERS, filtersToQuery, parseFilters, type Filters } from "@/lib/filters";
import { GENDERS, OCCASIONS, PRODUCT_TYPES, type Occasion } from "@/lib/types";
import { ProductCard, type CardProduct } from "../ProductCard";
import { L, T } from "../T";
import { useT } from "./lang";

export function Catalog({ products }: { products: CardProduct[] }) {
  const params = useSearchParams();
  const pathname = usePathname();
  const filters = useMemo(() => parseFilters(params), [params]);
  const onChange = (next: Filters) => {
    // Native history API: Next.js keeps useSearchParams in sync without a server round-trip.
    window.history.replaceState(null, "", `${pathname}${filtersToQuery(next)}`);
  };
  return <CatalogView products={products} filters={filters} onChange={onChange} />;
}

/** Server-rendered fallback (before the URL is read): the full, unfiltered grid. */
export function CatalogStatic({ products }: { products: CardProduct[] }) {
  return <CatalogView products={products} filters={EMPTY_FILTERS} />;
}

const chip = "press shrink-0 whitespace-nowrap border px-3 py-2 text-xs font-bold transition-colors";
const chipOn = "border-black bg-black text-white";
const chipOff = "border-neutral-300 bg-white text-black hover:border-black";

function CatalogView({
  products,
  filters,
  onChange,
}: {
  products: CardProduct[];
  filters: Filters;
  onChange?: (f: Filters) => void;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const results = useMemo(() => applyFilters(products, filters), [products, filters]);
  const brands = useMemo(
    () => [...new Set(products.map((p) => p.brand).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [products],
  );
  const active = countActive(filters);
  const set = (patch: Partial<Filters>) => onChange?.({ ...filters, ...patch });
  const toggleOccasion = (o: Occasion) =>
    set({ occasions: filters.occasions.includes(o) ? filters.occasions.filter((x) => x !== o) : [...filters.occasions, o] });

  return (
    <section id="catalog" className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-16 pt-8 sm:px-6">
      <SearchBox value={filters.q} onCommit={(q) => set({ q })} />

      {/* Quick filters */}
      <div className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6">
        <button type="button" onClick={() => setOpen(true)} className={`${chip} ${active ? chipOn : "border-black bg-white"}`} aria-haspopup="dialog">
          <T k="filters" />{active ? ` · ${active}` : ""}
        </button>
        <button
          type="button"
          onClick={() => set({ tag: filters.tag === "sale" ? null : "sale" })}
          className={`${chip} ${filters.tag === "sale" ? chipOn : chipOff}`}
          aria-pressed={filters.tag === "sale"}
        >
          <T k="sale" />
        </button>
        {OCCASIONS.map((o) => (
          <button
            key={o}
            type="button"
            onClick={() => toggleOccasion(o)}
            className={`${chip} ${filters.occasions.includes(o) ? chipOn : chipOff}`}
            aria-pressed={filters.occasions.includes(o)}
          >
            <L label={OCCASION_LABELS[o]} />
          </button>
        ))}
      </div>

      <div className="mt-6 flex items-center justify-between border-b border-black pb-3 text-xs">
        <span className="font-bold tabular-nums"><T k="resultsCount" vars={{ count: results.length }} /></span>
        {active || filters.q ? (
          <button type="button" className="press underline underline-offset-4" onClick={() => onChange?.(EMPTY_FILTERS)}>
            <T k="clearAll" />
          </button>
        ) : null}
      </div>

      {results.length === 0 ? (
        <div className="py-20 text-center">
          <p className="text-lg font-bold"><T k="noResults" /></p>
          <p className="mt-2 text-sm text-neutral-500"><T k="noResultsHint" /></p>
        </div>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-x-3 gap-y-10 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4">
          {results.map((p, i) => (
            <li key={p.id}>
              <ProductCard product={p} priority={i < 4} />
            </li>
          ))}
        </ul>
      )}

      {open ? (
        <FilterSheet
          filters={filters}
          brands={brands}
          resultCount={results.length}
          onSet={set}
          onToggleOccasion={toggleOccasion}
          onClear={() => onChange?.({ ...EMPTY_FILTERS, q: filters.q })}
          onClose={() => setOpen(false)}
          closeLabel={t("close")}
        />
      ) : null}
    </section>
  );
}

function SearchBox({ value, onCommit }: { value: string; onCommit: (q: string) => void }) {
  const t = useT();
  const [text, setText] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Follow external changes (e.g. "Clear all", back/forward navigation).
  useEffect(() => {
    setText(value);
  }, [value]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return (
    <form role="search" onSubmit={(e) => { e.preventDefault(); onCommit(text); }}>
      <label className="flex items-center gap-3 border-b-2 border-black pb-2">
        <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <circle cx="10.5" cy="10.5" r="6.5" />
          <path d="m15.5 15.5 5 5" />
        </svg>
        <span className="sr-only">{t("search")}</span>
        <input
          type="search"
          value={text}
          maxLength={80}
          placeholder={t("searchPlaceholder")}
          enterKeyHint="search"
          autoComplete="off"
          className="w-full bg-transparent py-1 text-base outline-none placeholder:text-neutral-400"
          onChange={(e) => {
            const v = e.target.value;
            setText(v);
            if (timer.current) clearTimeout(timer.current);
            timer.current = setTimeout(() => onCommit(v), 250);
          }}
        />
      </label>
    </form>
  );
}

function FilterSheet({
  filters, brands, resultCount, onSet, onToggleOccasion, onClear, onClose, closeLabel,
}: {
  filters: Filters;
  brands: string[];
  resultCount: number;
  onSet: (patch: Partial<Filters>) => void;
  onToggleOccasion: (o: Occasion) => void;
  onClear: () => void;
  onClose: () => void;
  closeLabel: string;
}) {
  const t = useT();
  const closeRef = useRef<HTMLButtonElement>(null);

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
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-labelledby="filters-title">
      <button type="button" className="absolute inset-0 bg-black/40" aria-label={closeLabel} tabIndex={-1} onClick={onClose} />
      <div className="sheet relative flex h-full w-full max-w-md flex-col bg-white">
        <div className="safe-top flex items-center justify-between border-b border-black px-4 py-3">
          <h2 id="filters-title" className="text-lg font-extrabold"><T k="filters" /></h2>
          <button ref={closeRef} type="button" onClick={onClose} className="press flex h-10 w-10 items-center justify-center" aria-label={closeLabel}>
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M5 5l14 14M19 5 5 19" />
            </svg>
          </button>
        </div>

        <div className="flex-1 space-y-8 overflow-y-auto px-4 py-6">
          <FilterGroup title={<T k="highlights" />}>
            <ChipButton on={filters.tag === "sale"} onClick={() => onSet({ tag: filters.tag === "sale" ? null : "sale" })}>
              <T k="sale" />
            </ChipButton>
            {(["bestseller", "new", "limited"] as const).map((b) => (
              <ChipButton key={b} on={filters.tag === b} onClick={() => onSet({ tag: filters.tag === b ? null : b })}>
                <L label={BADGE_LABELS[b]} />
              </ChipButton>
            ))}
          </FilterGroup>

          <FilterGroup title={<T k="occasion" />}>
            {OCCASIONS.map((o) => (
              <ChipButton key={o} on={filters.occasions.includes(o)} onClick={() => onToggleOccasion(o)}>
                <L label={OCCASION_LABELS[o]} />
              </ChipButton>
            ))}
          </FilterGroup>

          <FilterGroup title={<T k="type" />}>
            <ChipButton on={filters.type === null} onClick={() => onSet({ type: null })}><T k="all" /></ChipButton>
            {PRODUCT_TYPES.map((v) => (
              <ChipButton key={v} on={filters.type === v} onClick={() => onSet({ type: v })}>
                <L label={TYPE_LABELS[v]} />
              </ChipButton>
            ))}
          </FilterGroup>

          <FilterGroup title={<T k="gender" />}>
            <ChipButton on={filters.gender === null} onClick={() => onSet({ gender: null })}><T k="all" /></ChipButton>
            {GENDERS.map((g) => (
              <ChipButton key={g} on={filters.gender === g} onClick={() => onSet({ gender: g })}>
                <L label={GENDER_LABELS[g]} />
              </ChipButton>
            ))}
          </FilterGroup>

          {brands.length > 0 ? (
            <FilterGroup title={<T k="brand" />}>
              <select
                className="field w-full"
                value={filters.brand ?? ""}
                onChange={(e) => onSet({ brand: e.target.value || null })}
                aria-label={t("brand")}
              >
                <option value="">{t("allBrands")}</option>
                {brands.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </FilterGroup>
          ) : null}

          <FilterGroup title={<T k="price" />}>
            <div className="grid w-full grid-cols-2 gap-3">
              <label className="text-xs">
                <span className="mb-1 block text-neutral-500"><T k="priceMin" /></span>
                <input
                  type="number" inputMode="decimal" min={0} step="0.5" className="field w-full"
                  defaultValue={priceValue(filters.min)}
                  onChange={(e) => onSet({ min: parsePrice(e.target.value) })}
                />
              </label>
              <label className="text-xs">
                <span className="mb-1 block text-neutral-500"><T k="priceMax" /></span>
                <input
                  type="number" inputMode="decimal" min={0} step="0.5" className="field w-full"
                  defaultValue={priceValue(filters.max)}
                  onChange={(e) => onSet({ max: parsePrice(e.target.value) })}
                />
              </label>
            </div>
          </FilterGroup>
        </div>

        <div className="safe-bottom grid grid-cols-2 gap-3 border-t border-black px-4 py-3">
          <button type="button" className="btn-outline" onClick={onClear}><T k="clearAll" /></button>
          <button type="button" className="btn" onClick={onClose}>
            <T k="showResults" vars={{ count: resultCount }} />
          </button>
        </div>
      </div>
    </div>
  );
}

function FilterGroup({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="caps mb-3 text-[11px] font-bold">{title}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

function ChipButton({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on} className={`${chip} ${on ? chipOn : chipOff}`}>
      {children}
    </button>
  );
}
