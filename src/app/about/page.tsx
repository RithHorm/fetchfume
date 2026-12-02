import type { Metadata } from "next";
import Link from "next/link";
import { ABOUT } from "@/content/about";
import { SectionHeader } from "@/components/SectionHeader";
import { L, T } from "@/components/T";

export const metadata: Metadata = {
  title: "About",
  description: "FetchFume: designer perfumes, inspired alternatives and decants in Cambodia.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <>
      <SectionHeader as="h1" title={ABOUT.title} id="about-title" />
      <div className="mx-auto max-w-5xl px-4 pb-20 pt-8 sm:px-6">
        <p className="text-2xl font-extrabold leading-tight sm:text-4xl"><L label={ABOUT.lead} /></p>
        <div className="grid-lines mt-12 grid sm:grid-cols-3">
          {ABOUT.blocks.map((b, i) => (
            <section key={i} className="p-5 sm:p-6">
              <p className="mono text-xs font-bold" aria-hidden>{String(i + 1).padStart(2, "0")} /</p>
              <h2 className="mt-3 text-2xl font-black uppercase leading-none"><L label={b.title} /></h2>
              <p className="mt-3 text-[15px] leading-relaxed"><L label={b.text} /></p>
            </section>
          ))}
        </div>
        <div className="mt-10 flex flex-col gap-4 sm:flex-row">
          <Link href="/" className="btn"><T k="navShop" /> →</Link>
          <Link href="/finder" className="btn-outline"><T k="navFinder" /></Link>
        </div>
      </div>
    </>
  );
}
