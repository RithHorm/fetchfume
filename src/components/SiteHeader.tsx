import Image from "next/image";
import Link from "next/link";
import { SHOP_NAME } from "@/config";
import { CartButton } from "./client/CartButton";
import { MenuButton } from "./client/MenuSheet";

export function SiteHeader() {
  return (
    <header className="sticky top-[var(--safe-top)] z-40 h-[var(--header-h)] border-b-[3px] border-black bg-white">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-2 sm:px-4">
        <Link href="/" className="press flex items-center gap-2 px-2 py-2" aria-label={`${SHOP_NAME} home`}>
          {/* TODO(owner): replace /public/logo.png with the real logo (square PNG, at least 256×256). */}
          <Image src="/logo.png" alt="" width={28} height={28} priority className="h-7 w-7" />
          <span className="heavy text-lg uppercase tracking-tight">{SHOP_NAME}</span>
        </Link>
        <nav className="flex items-center gap-2" aria-label="Main">
          <CartButton />
          <MenuButton />
        </nav>
      </div>
    </header>
  );
}
