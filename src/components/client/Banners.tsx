"use client";

/**
 * Announcement bar + hero. The server picks banners at render time; after hydration the
 * browser re-checks today's date (Phnom Penh) so banners switch on the right day even if
 * the cached page is older.
 */
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { DEFAULT_HERO } from "@/content/default-hero";
import { pickBanners } from "@/lib/banner-pick";
import { phnomPenhDate } from "@/lib/format";
import { isSafeImageFilename, safeInternalLink } from "@/lib/safe";
import type { Banner } from "@/lib/types";
import { Bi } from "../T";

function useToday(serverToday: string): string {
  const [today, setToday] = useState(serverToday);
  useEffect(() => {
    const update = () => setToday(phnomPenhDate());
    update();
    // Re-check when the tab becomes visible again (e.g. left open overnight).
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  return today;
}

export function AnnouncementBar({ banners, serverToday }: { banners: Banner[]; serverToday: string }) {
  const today = useToday(serverToday);
  const { bar } = pickBanners(banners, today);
  if (!bar) return null;
  const link = safeInternalLink(bar.link);
  const text = <Bi en={bar.title.en || bar.title.km} km={bar.title.km} />;
  return (
    <div className="bg-black px-4 py-2 text-center text-xs font-bold text-white">
      {link ? (
        <Link href={link} className="underline-offset-4 hover:underline">{text}</Link>
      ) : (
        text
      )}
    </div>
  );
}

export function Hero({ banners, serverToday }: { banners: Banner[]; serverToday: string }) {
  const today = useToday(serverToday);
  const { hero } = pickBanners(banners, today);

  if (!hero) {
    return (
      <HeroLayout
        eyebrow={<Bi en={DEFAULT_HERO.eyebrow.en} km={DEFAULT_HERO.eyebrow.km} />}
        title={<Bi en={DEFAULT_HERO.title.en} km={DEFAULT_HERO.title.km} />}
        subtitle={<Bi en={DEFAULT_HERO.subtitle.en} km={DEFAULT_HERO.subtitle.km} />}
        button={<Bi en={DEFAULT_HERO.button.en} km={DEFAULT_HERO.button.km} />}
        link={DEFAULT_HERO.link}
        image={null}
      />
    );
  }

  const hasSubtitle = hero.subtitle.en || hero.subtitle.km;
  const hasButton = hero.button.en || hero.button.km;
  return (
    <HeroLayout
      title={<Bi en={hero.title.en || hero.title.km} km={hero.title.km} />}
      subtitle={hasSubtitle ? <Bi en={hero.subtitle.en || hero.subtitle.km} km={hero.subtitle.km} /> : null}
      button={hasButton ? <Bi en={hero.button.en || hero.button.km} km={hero.button.km} /> : null}
      link={safeInternalLink(hero.link)}
      image={hero.image && isSafeImageFilename(hero.image) ? hero.image : null}
    />
  );
}

function HeroLayout({
  eyebrow,
  title,
  subtitle,
  button,
  link,
  image,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle: ReactNode | null;
  button: ReactNode | null;
  link: string | null;
  image: string | null;
}) {
  return (
    <section className="border-b border-black">
      <div className="mx-auto grid max-w-6xl md:grid-cols-2">
        {image ? (
          <div className="relative aspect-[4/3] bg-neutral-100 md:order-2 md:aspect-auto md:min-h-[480px]">
            <Image src={`/banners/${image}`} alt="" fill priority sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
          </div>
        ) : null}
        <div className={`flex flex-col justify-end px-4 py-10 sm:px-6 md:py-16 ${image ? "" : "md:col-span-2 md:py-24"}`}>
          {eyebrow ? <p className="caps mb-4 text-[11px] font-bold text-neutral-500">{eyebrow}</p> : null}
          <h1 className={`font-extrabold leading-[1.02] tracking-tight ${image ? "text-4xl sm:text-5xl" : "max-w-3xl text-[2.6rem] sm:text-6xl md:text-7xl"}`}>
            {title}
          </h1>
          {subtitle ? <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-neutral-700">{subtitle}</p> : null}
          {button && link ? (
            <div className="mt-8">
              <Link href={link} className="btn">{button}</Link>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
