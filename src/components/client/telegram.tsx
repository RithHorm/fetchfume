"use client";

/**
 * Telegram Mini App integration.
 * Loads the official script, calls ready()/expand(), keeps OUR black/white colors,
 * shows Telegram's Back button on inner pages, and exposes the MainButton.
 * Outside Telegram everything here is a no-op.
 */
import Script from "next/script";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

const TelegramContext = createContext<TelegramWebApp | null>(null);

export function useTelegram(): TelegramWebApp | null {
  return useContext(TelegramContext);
}

export function TelegramProvider({ children }: { children: ReactNode }) {
  const [webApp, setWebApp] = useState<TelegramWebApp | null>(null);

  const init = useCallback(() => {
    const wa = window.Telegram?.WebApp;
    // Outside Telegram the script still loads, but there is no initData / platform.
    if (!wa || (!wa.initData && wa.platform === "unknown")) return;
    try {
      wa.ready();
      wa.expand();
      if (wa.isVersionAtLeast("6.1")) {
        wa.setHeaderColor("#ffffff");
        wa.setBackgroundColor("#ffffff");
      }
      if (wa.isVersionAtLeast("7.10")) wa.setBottomBarColor?.("#ffffff");
    } catch {
      /* older clients: ignore */
    }
    document.documentElement.setAttribute("data-tg", "1");
    setWebApp(wa);
  }, []);

  return (
    <TelegramContext.Provider value={webApp}>
      <Script src="https://telegram.org/js/telegram-web-app.js" strategy="afterInteractive" onReady={init} />
      <TelegramBackButton webApp={webApp} />
      {children}
    </TelegramContext.Provider>
  );
}

function TelegramBackButton({ webApp }: { webApp: TelegramWebApp | null }) {
  const pathname = usePathname();
  const router = useRouter();
  useEffect(() => {
    if (!webApp || !webApp.isVersionAtLeast("6.1")) return;
    const back = webApp.BackButton;
    if (pathname === "/") {
      back.hide();
      return;
    }
    const onBack = () => (window.history.length > 1 ? router.back() : router.push("/"));
    back.onClick(onBack);
    back.show();
    return () => {
      back.offClick(onBack);
    };
  }, [webApp, pathname, router]);
  return null;
}

/**
 * Shows Telegram's native MainButton (black, white text) while the calling component is mounted.
 * Returns true when the MainButton is active, so the page can hide its own duplicate button.
 */
export function useMainButton(text: string, onClick: () => void, options: { active?: boolean; visible?: boolean } = {}): boolean {
  const webApp = useTelegram();
  const { active = true, visible = true } = options;
  const handler = useRef(onClick);
  useEffect(() => {
    handler.current = onClick;
  });

  useEffect(() => {
    if (!webApp) return;
    const mb = webApp.MainButton;
    if (!visible) {
      mb.hide();
      return;
    }
    const cb = () => handler.current();
    mb.setParams({ text, color: "#000000", text_color: "#ffffff", is_active: active, is_visible: true });
    mb.onClick(cb);
    return () => {
      mb.offClick(cb);
      mb.hide();
    };
  }, [webApp, text, active, visible]);

  return Boolean(webApp) && visible;
}

/**
 * Opens a t.me link. Inside the Mini App: Telegram.WebApp.openTelegramLink.
 * Outside: same-tab navigation (window.location.href), NOT window.open. Mobile browsers block
 * window.open when it runs after an async step, but a same-tab navigation is always allowed.
 * Callers must save any state they need first (the page may unload).
 */
export function openTelegramLink(webApp: TelegramWebApp | null, url: string) {
  if (webApp) {
    webApp.openTelegramLink(url);
    return;
  }
  window.location.href = url;
}
