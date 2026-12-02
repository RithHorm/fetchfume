import Link from "next/link";
import type { ReactNode } from "react";
import { TELEGRAM_CHANNEL_URL } from "@/config";
import { faqItems } from "@/content/faq";
import {
  DECANTS, DESIGNER_VS_CLONE, FAQ_PREVIEW_LINK, HOW_TO_ORDER, SECTION_TITLES, TELEGRAM_BLOCK,
} from "@/content/home";
import type { Settings } from "@/lib/types";
import { SectionHeader } from "../SectionHeader";
import { L } from "../T";
import { TelegramIcon } from "../TelegramIcon";

const wrap = "mx-auto max-w-7xl px-4 sm:px-6";

function Section({ id, number, title, children }: { id: string; number: number; title: keyof typeof SECTION_TITLES; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-[calc(var(--safe-top)+var(--header-h))]">
      <SectionHeader number={number} title={SECTION_TITLES[title]} id={`${id}-title`} />
      <div className={`${wrap} py-10 sm:py-14`}>{children}</div>
    </section>
  );
}

export function HowToOrder({ number }: { number: number }) {
  return (
    <Section id="how-to-order" number={number} title="howToOrder">
      <ol className="grid-lines grid sm:grid-cols-3">
        {HOW_TO_ORDER.map((step, i) => (
          <li key={i} className="p-5 sm:p-6">
            <span className="display block text-8xl leading-none" aria-hidden>{i + 1}</span>
            <h3 className="mt-4 text-xl font-extrabold uppercase"><L label={step.title} /></h3>
            <p className="mt-2 text-[15px] leading-relaxed"><L label={step.text} /></p>
          </li>
        ))}
      </ol>
    </Section>
  );
}

export function DesignerVsClone({ number }: { number: number }) {
  const cols = [
    { data: DESIGNER_VS_CLONE.designer, inverted: true },
    { data: DESIGNER_VS_CLONE.clone, inverted: false },
  ];
  return (
    <Section id="designer-vs-clone" number={number} title="designerVsClone">
      <div className="grid border-[3px] border-black sm:grid-cols-2">
        {cols.map(({ data, inverted }, i) => (
          <div key={i} className={`p-5 sm:p-8 ${inverted ? "bg-black text-white" : "border-t-[3px] border-black sm:border-l-[3px] sm:border-t-0"}`}>
            <h3 className="display text-5xl sm:text-6xl"><L label={data.title} /></h3>
            <ul className="mt-6 space-y-3">
              {data.points.map((p, j) => (
                <li key={j} className={`flex gap-3 border-t-2 pt-3 text-[15px] font-medium ${inverted ? "border-white" : "border-black"}`}>
                  <span className="mono text-xs font-bold" aria-hidden>{String(j + 1).padStart(2, "0")}</span>
                  <L label={p} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Section>
  );
}

export function HowDecantsWork({ number }: { number: number }) {
  const max = Math.max(...DECANTS.sizes.map((s) => s.ml));
  return (
    <Section id="decants" number={number} title="decants">
      <div className="grid gap-10 md:grid-cols-2 md:items-end">
        <p className="text-xl font-semibold leading-snug sm:text-2xl"><L label={DECANTS.intro} /></p>
        <ul className="flex items-end gap-3" aria-label="10ml, 20ml, 30ml">
          {DECANTS.sizes.map((s) => (
            <li key={s.ml} className="flex flex-1 flex-col">
              <span className="heavy text-3xl">{s.ml}<span className="mono text-sm">ML</span></span>
              <span
                className="mt-2 block border-[3px] border-black bg-black shadow-[4px_4px_0_#000]"
                style={{ height: `${(s.ml / max) * 9}rem` }}
                aria-hidden
              />
              <span className="mono mt-3 text-[11px] font-bold leading-snug"><L label={s.note} /></span>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}

export function TelegramChannel({ number }: { number: number }) {
  return (
    <Section id="telegram" number={number} title="telegram">
      <div className="brut-box bg-black p-6 text-white sm:p-10">
        <p className="display break-all text-[11vw] sm:text-7xl" aria-hidden>@{TELEGRAM_CHANNEL_URL.split("/").pop()}</p>
        <p className="mt-5 max-w-xl text-base"><L label={TELEGRAM_BLOCK.text} /></p>
        <a
          href={TELEGRAM_CHANNEL_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-flex min-h-12 items-center gap-2 border-2 border-white bg-white px-5 py-3 text-sm font-extrabold uppercase text-black shadow-[4px_4px_0_#fff] outline-offset-4 transition-transform active:translate-x-1 active:translate-y-1 active:shadow-none"
        >
          <TelegramIcon />
          <L label={TELEGRAM_BLOCK.button} />
        </a>
      </div>
    </Section>
  );
}

export function FaqPreview({ number, settings }: { number: number; settings: Settings }) {
  const items = faqItems(settings).slice(0, 3);
  return (
    <Section id="faq" number={number} title="faq">
      <FaqList items={items} />
      <Link href="/faq" className="btn-outline mt-8">
        <L label={FAQ_PREVIEW_LINK} /> <span aria-hidden>→</span>
      </Link>
    </Section>
  );
}

export function FaqList({ items }: { items: ReturnType<typeof faqItems> }) {
  return (
    <div className="border-t-[3px] border-black">
      {items.map((item, i) => (
        <details key={item.id} id={item.id} className="group border-b-[3px] border-black">
          <summary className="flex cursor-pointer list-none items-start gap-4 py-5 [&::-webkit-details-marker]:hidden">
            <span className="mono pt-1 text-xs font-bold">{String(i + 1).padStart(2, "0")}</span>
            <span className="flex-1 text-lg font-extrabold uppercase leading-tight sm:text-2xl"><L label={item.q} /></span>
            <span className="heavy text-2xl leading-none transition-transform group-open:rotate-45" aria-hidden>+</span>
          </summary>
          <p className="pb-6 pl-8 text-[15px] leading-relaxed sm:pl-10"><L label={item.a} /></p>
        </details>
      ))}
    </div>
  );
}
