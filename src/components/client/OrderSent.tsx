"use client";

import Image from "next/image";
import { useMemo, useRef, useState, type MouseEvent } from "react";
import { PAYMENT, TELEGRAM_CHAT_URL, TELEGRAM_USERNAME } from "@/config";
import { buildTelegramOrderUrl, type PaymentMethod } from "@/lib/order";
import { Bi, T } from "../T";
import { TelegramIcon } from "../TelegramIcon";
import { copyText } from "./clipboard";
import { useT } from "./lang";
import { openTelegramLink, useTelegram } from "./telegram";

export interface PendingOrder {
  orderNumber: string;
  message: string;
  payment: PaymentMethod;
}

/**
 * Confirmation screen. Shown right after "Send order" (while Telegram opens) and rebuilt from
 * storage when the customer comes back. Fallbacks: copy the message, or open our chat without text.
 */
export function OrderSent({ order, onDone }: { order: PendingOrder; onDone: () => void }) {
  const t = useT();
  const webApp = useTelegram();
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const [showMessage, setShowMessage] = useState(false);
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const prefilled = useMemo(() => buildTelegramOrderUrl(TELEGRAM_USERNAME, order.message).prefilled, [order.message]);

  const copy = async () => {
    const ok = await copyText(order.message);
    setCopyState(ok ? "copied" : "failed");
    if (!ok) {
      // Show the text selected so the customer can use the system "Copy" menu.
      setShowMessage(true);
      requestAnimationFrame(() => {
        boxRef.current?.focus();
        boxRef.current?.select();
      });
    }
  };

  // Plain chat link (no text). Inside the Mini App it must go through Telegram.WebApp.
  const openChat = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!webApp) return; // normal link navigation
    e.preventDefault();
    openTelegramLink(webApp, TELEGRAM_CHAT_URL);
  };

  return (
    <div className="mx-auto max-w-2xl">
      <p className="mono text-xs font-bold uppercase"><T k="orderNumber" /></p>
      <p className="mono mt-1 select-all break-all text-4xl font-bold tracking-tight sm:text-5xl">{order.orderNumber}</p>
      <h1 className="display mt-8 text-6xl sm:text-7xl"><T k="orderSentTitle" /></h1>

      <div className="brut-box mt-8 bg-black p-5 text-white" role="status">
        <p className="mono text-[11px] font-bold uppercase">— Telegram</p>
        <p className="mt-2 text-lg font-extrabold leading-snug">
          {prefilled ? <T k="orderReadyNote" /> : <T k="orderCopyOnlyNote" />}
        </p>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <button type="button" className="btn" onClick={copy}>
          {copyState === "copied" ? <>✓ <T k="copied" /></> : <T k="copyMessage" />}
        </button>
        <a href={TELEGRAM_CHAT_URL} className="btn-outline" onClick={openChat}>
          <TelegramIcon />
          <T k="openOurChat" />
        </a>
      </div>
      {copyState === "failed" ? <p className="mt-3 text-sm font-bold" role="alert"><T k="copyFailedHint" /></p> : null}

      <details className="mt-6 border-y-2 border-black py-4" open={showMessage} onToggle={(e) => setShowMessage(e.currentTarget.open)}>
        <summary className="mono cursor-pointer text-xs font-bold uppercase"><T k="yourMessage" /></summary>
        <textarea
          id="order-message"
          ref={boxRef}
          readOnly
          value={order.message}
          rows={10}
          aria-label={t("yourMessage")}
          className="field mono mt-4 w-full text-xs leading-relaxed"
          onFocus={(e) => e.currentTarget.select()}
        />
      </details>

      <section className="mt-12">
        <h2 className="mb-4 flex items-baseline gap-3 border-b-[3px] border-black pb-2">
          <span className="mono text-xs font-bold" aria-hidden>01 /</span>
          <span className="text-2xl font-black uppercase"><T k="paymentInstructions" /></span>
        </h2>
        {order.payment === "aba" ? (
          <div className="space-y-5">
            <p className="text-base font-semibold leading-relaxed"><T k="abaInstruction" vars={{ order: order.orderNumber }} /></p>
            <p className="mono border-2 border-black p-3 text-sm font-bold"><Bi en={PAYMENT.abaNote.en} km={PAYMENT.abaNote.km} /></p>
            <div className="relative mx-auto aspect-square w-full max-w-[300px] border-[3px] border-black bg-white shadow-[6px_6px_0_#000]">
              <Image src={PAYMENT.khqrImage} alt={t("khqrAlt")} fill sizes="300px" className="object-contain p-3" />
            </div>
          </div>
        ) : (
          <p className="text-base font-semibold leading-relaxed"><T k="codInstruction" /></p>
        )}
      </section>

      <p className="display mt-12 text-3xl sm:text-4xl"><T k="weWillConfirm" /></p>

      <div className="mt-10 border-t-[3px] border-black pt-6">
        <button type="button" className="btn w-full" onClick={onDone}><T k="done" /></button>
        <p className="mono mt-3 text-center text-[11px] font-bold uppercase"><T k="doneHint" /></p>
      </div>
    </div>
  );
}
