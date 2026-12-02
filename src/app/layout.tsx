import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Kantumruy_Pro } from "next/font/google";
import type { ReactNode } from "react";
import { DEFAULT_LANG, getSiteUrl, SHOP_NAME } from "@/config";
import { getBanners, getCartProducts, getSettings } from "@/data";
import { phnomPenhDate } from "@/lib/format";
import { AnnouncementBar } from "@/components/client/Banners";
import { CartProvider } from "@/components/client/cart";
import { TelegramProvider } from "@/components/client/telegram";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

// Fonts are downloaded at build time and served from our own domain (no runtime Google requests).
const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "700", "800", "900"],
  variable: "--font-inter",
  display: "swap",
});
// Small details only (sizes, ml, order numbers, section numbers).
const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-mono-face",
  display: "swap",
});
const kantumruy = Kantumruy_Pro({
  subsets: ["khmer"],
  weight: ["400", "700"],
  variable: "--font-kantumruy",
  display: "swap",
  preload: false, // only downloaded when Khmer text is actually shown
});

export const revalidate = 300;

const description = "Authentic designer perfumes, inspired alternatives and 10/20/30ml decants. Delivery across Cambodia. Order on Telegram.";

export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(getSiteUrl()),
    title: { default: `${SHOP_NAME} · Perfumes in Cambodia`, template: `%s · ${SHOP_NAME}` },
    description,
    openGraph: {
      type: "website",
      siteName: SHOP_NAME,
      title: `${SHOP_NAME} · Perfumes in Cambodia`,
      description,
      images: [{ url: "/og-default.png", width: 1200, height: 630, alt: SHOP_NAME }],
    },
    twitter: { card: "summary_large_image" },
    icons: { icon: "/logo.png", apple: "/logo.png" },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const [cartProducts, settings, banners] = await Promise.all([getCartProducts(), getSettings(), getBanners()]);
  const bars = banners.filter((b) => b.type === "bar");

  return (
    <html
      lang={DEFAULT_LANG}
      data-lang={DEFAULT_LANG}
      className={`${inter.variable} ${mono.variable} ${kantumruy.variable}`}
      // lang-init.js may switch the language before React loads.
      suppressHydrationWarning
    >
      <head>
        {/* Tiny same-origin script: applies the saved language before first paint. */}
        <script src="/lang-init.js" />
      </head>
      <body className="flex flex-col">
        <TelegramProvider>
          <CartProvider products={cartProducts} settings={settings}>
            <AnnouncementBar banners={bars} serverToday={phnomPenhDate()} />
            <SiteHeader />
            <main className="flex-1">{children}</main>
            <SiteFooter />
          </CartProvider>
        </TelegramProvider>
      </body>
    </html>
  );
}
