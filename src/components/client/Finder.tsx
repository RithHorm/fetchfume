"use client";

/**
 * Scent Finder quiz: occasion -> vibe -> budget per 10ml -> 3 suggestions.
 * Answers live only in this component's state: nothing is stored or sent.
 */
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { OCCASION_LABELS } from "@/i18n/labels";
import type { MessageKey } from "@/i18n";
import { BUDGETS, findScents, VIBES, type Budget, type Vibe } from "@/lib/finder";
import { OCCASIONS, type Occasion } from "@/lib/types";
import { ProductCard, type CardProduct } from "../ProductCard";
import { L, T } from "../T";

const VIBE_KEYS: Record<Vibe, { title: MessageKey; hint: MessageKey }> = {
  fresh: { title: "vibeFresh", hint: "vibeFreshHint" },
  sweet: { title: "vibeSweet", hint: "vibeSweetHint" },
  woody: { title: "vibeWoody", hint: "vibeWoodyHint" },
  spicy: { title: "vibeSpicy", hint: "vibeSpicyHint" },
};
const BUDGET_KEYS: Record<Budget, MessageKey> = { low: "budgetLow", mid: "budgetMid", high: "budgetHigh", any: "budgetAny" };

export function Finder({ products }: { products: CardProduct[] }) {
  const [occasion, setOccasion] = useState<Occasion | null>(null);
  const [vibe, setVibe] = useState<Vibe | null>(null);
  const [budget, setBudget] = useState<Budget | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);

  const step = occasion === null ? 1 : vibe === null ? 2 : budget === null ? 3 : 4;

  // Move focus to the new question/results for keyboard and screen-reader users.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    headingRef.current?.focus({ preventScroll: true });
    headingRef.current?.scrollIntoView({ block: "nearest" });
  }, [step]);

  const back = () => {
    if (budget !== null) setBudget(null);
    else if (vibe !== null) setVibe(null);
    else setOccasion(null);
  };
  const restart = () => {
    setOccasion(null);
    setVibe(null);
    setBudget(null);
  };

  const results = occasion && vibe && budget ? findScents(products, { occasion, vibe, budget }) : [];

  return (
    <div>
      <Progress step={Math.min(step, 3)} done={step === 4} />

      {step === 1 ? (
        <Question headingRef={headingRef} title={<T k="finderQ1" />}>
          {OCCASIONS.map((o, i) => (
            <Option key={o} index={i} onClick={() => setOccasion(o)} title={<L label={OCCASION_LABELS[o]} />} />
          ))}
        </Question>
      ) : step === 2 ? (
        <Question headingRef={headingRef} title={<T k="finderQ2" />} onBack={back}>
          {VIBES.map((v, i) => (
            <Option key={v} index={i} onClick={() => setVibe(v)} title={<T k={VIBE_KEYS[v].title} />} hint={<T k={VIBE_KEYS[v].hint} />} />
          ))}
        </Question>
      ) : step === 3 ? (
        <Question headingRef={headingRef} title={<T k="finderQ3" />} onBack={back}>
          {BUDGETS.map((b, i) => (
            <Option key={b} index={i} onClick={() => setBudget(b)} title={<T k={BUDGET_KEYS[b]} />} />
          ))}
        </Question>
      ) : (
        <section aria-labelledby="finder-results">
          <h2 id="finder-results" ref={headingRef} tabIndex={-1} className="display text-5xl outline-none sm:text-7xl">
            <T k="finderResults" />
          </h2>
          <p className="mono mt-3 text-xs font-bold uppercase">
            {occasion ? <L label={OCCASION_LABELS[occasion]} /> : null}
            {" · "}
            {vibe ? <T k={VIBE_KEYS[vibe].title} /> : null}
            {" · "}
            {budget ? <T k={BUDGET_KEYS[budget]} /> : null}
          </p>
          {results.length === 0 ? (
            <p className="brut-box mt-6 p-6 font-bold"><T k="finderNone" /></p>
          ) : (
            <ul className="grid-lines mt-6 grid grid-cols-2 sm:grid-cols-3">
              {results.map((p, i) => (
                <li key={p.id} className={i === 2 ? "col-span-2 sm:col-span-1" : ""}>
                  <ProductCard product={p} />
                </li>
              ))}
            </ul>
          )}
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <button type="button" className="btn-outline" onClick={restart}>
              <T k="finderStartOver" />
            </button>
            {occasion ? (
              <Link href={`/?occasion=${occasion}#shop`} className="btn">
                <T k="finderSeeAll" vars={{ occasion: OCCASION_LABELS[occasion] }} /> <span aria-hidden>→</span>
              </Link>
            ) : null}
          </div>
        </section>
      )}
    </div>
  );
}

function Progress({ step, done }: { step: number; done: boolean }) {
  return (
    <div className="mb-8">
      <p className="mono mb-2 text-xs font-bold uppercase">
        <T k="finderStep" vars={{ n: step }} />
      </p>
      <div className="grid grid-cols-3 border-2 border-black" aria-hidden>
        {[1, 2, 3].map((i) => (
          <span key={i} className={`h-3 ${i > 1 ? "border-l-2 border-black" : ""} ${i < step || done || i === step ? "bg-black" : "bg-white"}`} />
        ))}
      </div>
    </div>
  );
}

function Question({
  title,
  children,
  onBack,
  headingRef,
}: {
  title: ReactNode;
  children: ReactNode;
  onBack?: () => void;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}) {
  return (
    <section>
      <h2 ref={headingRef} tabIndex={-1} className="display text-5xl outline-none sm:text-7xl">{title}</h2>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">{children}</div>
      {onBack ? (
        <button type="button" className="press mono mt-8 text-xs font-bold uppercase underline underline-offset-4" onClick={onBack}>
          ← <T k="finderBack" />
        </button>
      ) : null}
    </section>
  );
}

function Option({ index, title, hint, onClick }: { index: number; title: ReactNode; hint?: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex min-h-20 items-center gap-4 border-[3px] border-black bg-white p-4 text-left shadow-[4px_4px_0_#000] transition-transform duration-100 active:translate-x-1 active:translate-y-1 active:shadow-none hover:bg-black hover:text-white"
    >
      <span className="mono text-xs font-bold" aria-hidden>{String(index + 1).padStart(2, "0")}</span>
      <span className="flex-1">
        <span className="block text-2xl font-black uppercase leading-none">{title}</span>
        {hint ? <span className="mono mt-1.5 block text-[11px] font-bold uppercase">{hint}</span> : null}
      </span>
      <span className="heavy text-2xl" aria-hidden>→</span>
    </button>
  );
}
