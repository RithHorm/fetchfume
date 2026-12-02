"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { PAYMENT, TELEGRAM_CHAT_URL } from "@/config";
import type { PaymentMethod } from "@/lib/order";
import { Bi, T } from "../T";
import { TelegramIcon } from "../TelegramIcon";
import { copyText } from "./clipboard";
import { useT } from "./lang";
import { openTelegramLink, useTelegram } from "./telegram";

export interface PendingOrder {
  orderNumber: string;
  message: string;
  payment: PaymentMethod;
  /** Whether the automatic copy worked. */
  copied: boolean;
}

/** Confirmation screen: order number, how to send the message, payment instructions. */
export function OrderSent({ order, onDone }: { order: PendingOrder; onDone: () => void }) {
  const t = useT();
  const webApp = useTelegram();
  const [manualCopied, setManualCopied] = useState(false);
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const open = () => openTelegramLink(webApp, TELEGRAM_CHAT_URL);

  const copyAgain = async () => {
    const ok = await copyText(order.message);
    setManualCopied(ok);
    if (!ok) {
      // Leave the text selected so the customer can use the system "Copy" menu.
      boxRef.current?.focus();
      boxRef.current?.select();
    }
  };

  const messageBox = (
    <div>
      <label htmlFor="order-message" className="caps mb-2 block text-[11px] font-bold"><T k="yourMessage" /></label>
      <textarea
        id="order-message"
        ref={boxRef}
        readOnly
        value={order.message}
        rows={10}
        className="field w-full font-mono text-xs leading-relaxed"
        onFocus={(e) => e.currentTarget.select()}
        onClick={(e) => e.currentTarget.select()}
      />
      <button type="button" className="btn mt-3 w-full" onClick={copyAgain}>
        {manualCopied ? <T k="copied" /> : <T k="copyMessage" />}
      </button>
    </div>
  );

  return (
    <div className="mx-auto max-w-xl">
      <p className="caps text-[11px] font-bold text-neutral-500"><T k="orderNumber" /></p>
      <p className="mt-1 select-all font-mono text-3xl font-extrabold tracking-tight">{order.orderNumber}</p>
      <h1 className="mt-8 text-3xl font-extrabold"><T k="orderSentTitle" /></h1>

      <div className="mt-6 space-y-4">
        {order.copied ? (
          <>
            <div className="border border-black p-4">
              <p className="font-bold">✓ <T k="stepCopied" /></p>
              <p className="mt-1 text-sm text-neutral-600"><T k="stepPasteHint" /></p>
            </div>
            <button type="button" className="btn-outline w-full" onClick={open}>
              <TelegramIcon />
              <T k="openTelegramAgain" />
            </button>
            <details className="border-t border-neutral-200 pt-4">
              <summary className="cursor-pointer text-sm underline underline-offset-4"><T k="yourMessage" /></summary>
              <div className="mt-4">{messageBox}</div>
            </details>
          </>
        ) : (
          <>
            <p className="border border-black p-4 text-sm font-bold" role="status"><T k="copyFailed" /></p>
            {messageBox}
            <button type="button" className={manualCopied ? "btn w-full" : "btn-outline w-full"} onClick={open}>
              <TelegramIcon />
              <T k="openTelegram" />
            </button>
          </>
        )}
      </div>

      <section className="mt-10 border-t border-black pt-6">
        <h2 className="caps mb-3 text-[11px] font-bold"><T k="paymentInstructions" /></h2>
        {order.payment === "aba" ? (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed"><T k="abaInstruction" vars={{ order: order.orderNumber }} /></p>
            <p className="text-sm font-bold"><Bi en={PAYMENT.abaNote.en} km={PAYMENT.abaNote.km} /></p>
            <div className="relative mx-auto aspect-square w-full max-w-[280px] border border-black bg-white">
              <Image src={PAYMENT.khqrImage} alt={t("khqrAlt")} fill sizes="280px" className="object-contain p-2" />
            </div>
          </div>
        ) : (
          <p className="text-sm leading-relaxed"><T k="codInstruction" /></p>
        )}
      </section>

      <div className="mt-10 border-t border-black pt-6">
        <button type="button" className="btn w-full" onClick={onDone}><T k="done" /></button>
        <p className="mt-2 text-center text-xs text-neutral-500"><T k="doneHint" /></p>
      </div>
    </div>
  );
}
