"use client";

/**
 * Announcement bar + the shared "today" hook. The server picks banners at render time; after
 * hydration the browser re-checks today's date (Phnom Penh) so banners switch on the right day
 * even if the cached page is older. The homepage hero lives in components/home/Hero.tsx.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { pickBanners } from "@/lib/banner-pick";
import { phnomPenhDate } from "@/lib/format";
import { safeInternalLink } from "@/lib/safe";
import type { Banner } from "@/lib/types";
import { Bi } from "../T";

export function useToday(serverToday: string): string {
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

/** Shown only when an active "bar" row matches today's date. */
export function AnnouncementBar({ banners, serverToday }: { banners: Banner[]; serverToday: string }) {
  const today = useToday(serverToday);
  const { bar } = pickBanners(banners, today);
  if (!bar) return null;
  const link = safeInternalLink(bar.link);
  const text = <Bi en={bar.title.en || bar.title.km} km={bar.title.km} />;
  return (
    <div className="mono bg-black px-4 py-2 text-center text-[11px] font-bold uppercase tracking-wide text-white">
      {link ? (
        <Link href={link} className="underline underline-offset-4">
          {text}
          <span aria-hidden>{" →"}</span>
        </Link>
      ) : (
        text
      )}
    </div>
  );
}
