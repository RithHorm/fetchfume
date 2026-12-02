import { SHOP_NAME, TELEGRAM_CHANNEL_URL } from "@/config";
import { FMark } from "./FMark";
import { T } from "./T";
import { TelegramIcon } from "./TelegramIcon";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-black">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-12 sm:px-6 md:flex-row md:items-end md:justify-between">
        <div>
          <FMark className="h-10 w-10" />
          <p className="mt-4 max-w-xs text-sm text-neutral-600"><T k="footerTagline" /></p>
        </div>
        <div className="flex flex-col gap-4 md:items-end">
          <a href={TELEGRAM_CHANNEL_URL} target="_blank" rel="noopener noreferrer" className="btn-outline">
            <TelegramIcon />
            <T k="followChannel" />
          </a>
          <p className="text-xs text-neutral-500">
            © {new Date().getFullYear()} {SHOP_NAME}. <T k="rights" />
          </p>
        </div>
      </div>
    </footer>
  );
}
