import Image from "next/image";
import Link from "next/link";
import { SHOP_NAME } from "@/config";
import { CartButton } from "./client/CartButton";
import { LangToggle } from "./client/lang";

export function SiteHeader() {
  return (
    <header className="sticky top-[var(--safe-top)] z-40 border-b border-black bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-2 sm:px-4">
        <Link href="/" className="press flex items-center gap-2 px-2" aria-label={`${SHOP_NAME} home`}>
          {/* TODO(owner): replace /public/logo.png with the real logo (square PNG, at least 256×256). */}
          <Image src="/logo.png" alt="" width={28} height={28} priority className="h-7 w-7" />
          <span className="text-base font-extrabold tracking-[0.18em]">{SHOP_NAME.toUpperCase()}</span>
        </Link>
        <nav className="flex items-center">
          <LangToggle />
          <CartButton />
        </nav>
      </div>
    </header>
  );
}
