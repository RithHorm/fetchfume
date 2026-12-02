import Link from "next/link";
import { SHOP_NAME, TELEGRAM_CHANNEL_URL } from "@/config";
import type { MessageKey } from "@/i18n";
import { T } from "./T";
import { TelegramIcon } from "./TelegramIcon";

const LINKS: { href: string; k: MessageKey }[] = [
  { href: "/", k: "navShop" },
  { href: "/finder", k: "navFinder" },
  { href: "/#how-to-order", k: "navHowToOrder" },
  { href: "/faq", k: "navFaq" },
  { href: "/about", k: "navAbout" },
];

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t-[3px] border-black bg-black text-white">
      <div className="mx-auto max-w-7xl px-4 pb-10 pt-12 sm:px-6">
        <p className="display latin text-[14.5vw] leading-[0.8] sm:text-[12vw] lg:text-[9rem]" aria-hidden>
          {SHOP_NAME}
        </p>
        <div className="mt-10 grid gap-10 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <p className="max-w-xs text-sm text-white"><T k="footerTagline" /></p>
            <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-3">
              {LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-sm font-extrabold uppercase underline-offset-4 hover:underline">
                    <T k={l.k} />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <a
            href={TELEGRAM_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center gap-2 border-2 border-white px-5 py-3 text-sm font-extrabold uppercase shadow-[4px_4px_0_#fff] transition-transform active:translate-x-1 active:translate-y-1 active:shadow-none"
          >
            <TelegramIcon />
            <T k="followChannel" />
          </a>
        </div>
        <p className="mono mt-10 border-t-2 border-white pt-4 text-[11px]">
          © {new Date().getFullYear()} {SHOP_NAME}. <T k="rights" />
        </p>
      </div>
    </footer>
  );
}
