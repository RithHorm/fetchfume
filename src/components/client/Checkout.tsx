"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { TELEGRAM_USERNAME } from "@/config";
import { sizeLabel } from "@/i18n/size";
import type { MessageKey } from "@/i18n";
import { formatUSD } from "@/lib/format";
import {
  buildOrderMessage, buildTelegramOrderUrl, FIELD_LIMITS, generateOrderNumber, TELEGRAM_MESSAGE_LIMIT, type PaymentMethod,
} from "@/lib/order";
import { normalizeCambodianPhone } from "@/lib/phone";
import type { DeliveryArea } from "@/lib/pricing";
import { findProvince, PROVINCES } from "@/lib/provinces";
import { cleanLine, cleanMultiline } from "@/lib/safe";
import { OrderTotals } from "../OrderTotals";
import { L, T } from "../T";
import { TelegramIcon } from "../TelegramIcon";
import { useCart } from "./cart";
import { CartNotices } from "./CartNotices";
import { copyText } from "./clipboard";
import { useLang, useT } from "./lang";
import { OrderSent, type PendingOrder } from "./OrderSent";
import { STORAGE_KEYS, storageGet, storageRemove, storageSet } from "./storage";
import { openTelegramLink, useMainButton, useTelegram } from "./telegram";

/** Untrusted JSON from storage. Older saved orders may still carry a `copied` field; it is ignored. */
function parsePending(raw: string | null): PendingOrder | null {
  if (!raw) return null;
  try {
    const p = JSON.parse(raw) as Partial<PendingOrder>;
    if (
      typeof p.orderNumber === "string" && /^FF-\d{6}-[A-Z0-9]{4}$/.test(p.orderNumber) &&
      typeof p.message === "string" && p.message.length <= TELEGRAM_MESSAGE_LIMIT &&
      (p.payment === "aba" || p.payment === "cod")
    ) {
      return { orderNumber: p.orderNumber, message: p.message, payment: p.payment };
    }
  } catch {
    /* ignore corrupt data */
  }
  return null;
}

export function Checkout() {
  const router = useRouter();
  const { ready, lines, clear } = useCart();
  const [pending, setPending] = useState<PendingOrder | null>(null);
  const [loaded, setLoaded] = useState(false);

  // A sent-but-not-finished order survives a reload (e.g. after switching to Telegram).
  useEffect(() => {
    setPending(parsePending(storageGet(STORAGE_KEYS.pendingOrder)));
    setLoaded(true);
  }, []);

  if (!ready || !loaded) {
    return <p className="py-20 text-center text-sm"><T k="loading" /></p>;
  }

  if (pending) {
    return (
      <OrderSent
        order={pending}
        onDone={() => {
          clear(); // the cart is cleared only when the customer taps Done
          storageRemove(STORAGE_KEYS.pendingOrder);
          setPending(null);
          router.push("/");
        }}
      />
    );
  }

  if (lines.length === 0) {
    return (
      <div className="py-16 text-center">
        <CartNotices />
        <p className="text-xl font-extrabold"><T k="emptyCart" /></p>
        <Link href="/" className="btn mt-8"><T k="continueShopping" /></Link>
      </div>
    );
  }

  return (
    <CheckoutForm
      onSent={(order) => {
        // Saved BEFORE Telegram opens: if the browser leaves this page, the confirmation
        // screen is rebuilt from storage when the customer comes back.
        storageSet(STORAGE_KEYS.pendingOrder, JSON.stringify(order));
        setPending(order);
        window.scrollTo({ top: 0 });
      }}
    />
  );
}

type Errors = Partial<Record<"name" | "phone" | "province" | "address", MessageKey>>;

function CheckoutForm({ onSent }: { onSent: (order: PendingOrder) => void }) {
  const t = useT();
  const lang = useLang();
  const webApp = useTelegram();
  const { price } = useCart();
  const formRef = useRef<HTMLFormElement>(null);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [area, setArea] = useState<DeliveryArea>("phnom_penh");
  const [province, setProvince] = useState("");
  const [address, setAddress] = useState("");
  const [payment, setPayment] = useState<PaymentMethod>("aba");
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  const cart = price(area);

  const tgButton = useMainButton(t("sendOrderShort"), () => formRef.current?.requestSubmit(), { active: !busy });

  function validate(): { errors: Errors; phone: string | null } {
    const e: Errors = {};
    if (!cleanLine(name, FIELD_LIMITS.name)) e.name = "errName";
    const normalizedPhone = normalizeCambodianPhone(phone);
    if (!normalizedPhone) e.phone = "errPhone";
    if (area === "province" && !findProvince(province)) e.province = "errProvince";
    if (cleanMultiline(address, FIELD_LIMITS.address).length < 3) e.address = "errAddress";
    return { errors: e, phone: normalizedPhone };
  }

  // Deliberately synchronous (no await before navigating): mobile browsers block opening
  // links after an async delay. Order: start the copy, save the order, then open Telegram.
  function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    if (busy) return;
    const result = validate();
    setErrors(result.errors);
    const firstError = Object.keys(result.errors)[0];
    if (firstError) {
      formRef.current?.querySelector<HTMLElement>(`[name="${firstError}"]`)?.focus();
      return;
    }
    if (cart.lines.length === 0) return;

    setBusy(true);
    const orderNumber = generateOrderNumber();
    const message = buildOrderMessage({
      orderNumber,
      cart,
      customer: {
        name,
        phone: result.phone ?? phone,
        area,
        provinceName: area === "province" ? findProvince(province)?.en : undefined,
        address,
        payment,
      },
    });
    // 1. Copy silently as a backup for the prefilled text (not awaited; failure is ignored).
    void copyText(message).catch(() => false);
    // 2. Our chat with the order pre-typed (plain chat link if the message is too long).
    const { url } = buildTelegramOrderUrl(TELEGRAM_USERNAME, message);
    // 3. Save the order and show the confirmation screen.
    onSent({ orderNumber, message, payment });
    // 4. Open Telegram (Mini App: openTelegramLink; browser: same-tab navigation).
    openTelegramLink(webApp, url);
    setBusy(false);
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="grid gap-10 md:grid-cols-[1fr_340px]">
      <div className="space-y-8">
        <CartNotices />
        <Section title={<T k="yourDetails" />}>
          <Field label={<T k="name" />} error={errors.name}>
            {(id, describedBy) => (
              <input
                id={id} name="name" className="field w-full" autoComplete="name" maxLength={FIELD_LIMITS.name}
                value={name} onChange={(e) => setName(e.target.value)}
                aria-invalid={Boolean(errors.name)} aria-describedby={describedBy}
              />
            )}
          </Field>
          <Field label={<T k="phone" />} error={errors.phone} hint={<T k="phoneHint" />}>
            {(id, describedBy) => (
              <input
                id={id} name="phone" type="tel" inputMode="tel" className="field w-full" autoComplete="tel"
                maxLength={FIELD_LIMITS.phone} placeholder="012 345 678"
                value={phone} onChange={(e) => setPhone(e.target.value)}
                aria-invalid={Boolean(errors.phone)} aria-describedby={describedBy}
              />
            )}
          </Field>
        </Section>

        <Section title={<T k="deliveryArea" />}>
          <div className="grid grid-cols-2 gap-2" role="radiogroup">
            <Choice name="area" checked={area === "phnom_penh"} onChange={() => setArea("phnom_penh")} title={<T k="phnomPenh" />} />
            <Choice name="area" checked={area === "province"} onChange={() => setArea("province")} title={<T k="province" />} />
          </div>
          {area === "province" ? (
            <Field label={<T k="province" />} error={errors.province}>
              {(id, describedBy) => (
                <select
                  id={id} name="province" className="field w-full" value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  aria-invalid={Boolean(errors.province)} aria-describedby={describedBy}
                >
                  <option value="">{t("chooseProvince")}</option>
                  {PROVINCES.map((p) => (
                    <option key={p.id} value={p.id}>{lang === "km" ? `${p.km} (${p.en})` : p.en}</option>
                  ))}
                </select>
              )}
            </Field>
          ) : null}
          <Field label={<T k="address" />} error={errors.address} hint={<T k="addressHint" />}>
            {(id, describedBy) => (
              <textarea
                id={id} name="address" rows={3} className="field w-full resize-y" autoComplete="street-address"
                maxLength={FIELD_LIMITS.address}
                value={address} onChange={(e) => setAddress(e.target.value)}
                aria-invalid={Boolean(errors.address)} aria-describedby={describedBy}
              />
            )}
          </Field>
        </Section>

        <Section title={<T k="paymentMethod" />}>
          <div className="grid gap-2" role="radiogroup">
            <Choice name="payment" checked={payment === "aba"} onChange={() => setPayment("aba")} title={<T k="payAba" />} hint={<T k="payAbaHint" />} />
            <Choice name="payment" checked={payment === "cod"} onChange={() => setPayment("cod")} title={<T k="payCod" />} hint={<T k="payCodHint" />} />
          </div>
          <p className="text-xs"><T k="noOnlinePayment" /></p>
        </Section>
      </div>

      <aside className="brut-box p-4 md:sticky md:top-[calc(var(--safe-top)+var(--header-h)+1.5rem)] md:self-start">
        <h2 className="mb-4 text-2xl font-black uppercase"><T k="orderSummary" /></h2>
        <ul className="mb-4 space-y-3 border-y-[3px] border-black py-4 text-sm">
          {cart.lines.map((l) => (
            <li key={`${l.id}-${l.size}`} className="flex justify-between gap-3">
              <span className="min-w-0">
                <span className="block truncate font-bold">{l.name}</span>
                <span className="text-xs">
                  <span className="mono uppercase"><L label={sizeLabel(l.size, l.ml)} /> × {l.qty}</span>
                  {l.onSale ? <> · <T k="sale" /></> : null}
                </span>
              </span>
              <span className="shrink-0 tabular-nums">{formatUSD(l.lineTotal)}</span>
            </li>
          ))}
        </ul>
        <OrderTotals cart={cart} />
        {Object.keys(errors).length > 0 ? (
          <p className="mt-4 text-sm font-bold" role="alert"><T k="fixErrors" /></p>
        ) : null}
        {!tgButton ? (
          <button type="submit" className="btn mt-6 w-full" disabled={busy}>
            <TelegramIcon />
            <T k="sendOrder" />
          </button>
        ) : null}
      </aside>
    </form>
  );
}

function Section({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <section className="space-y-4">
      <h2 className="border-b-[3px] border-black pb-2 text-2xl font-black uppercase">{title}</h2>
      {children}
    </section>
  );
}

function Field({
  label,
  error,
  hint,
  children,
}: {
  label: ReactNode;
  error?: MessageKey;
  hint?: ReactNode;
  children: (id: string, describedBy: string | undefined) => ReactNode;
}) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errId = `${id}-err`;
  const describedBy = [hint ? hintId : null, error ? errId : null].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-bold">{label}</label>
      {children(id, describedBy)}
      {hint && !error ? <p id={hintId} className="mt-1 text-xs">{hint}</p> : null}
      {error ? <p id={errId} className="mt-1 text-xs font-bold"><span aria-hidden>! </span><T k={error} /></p> : null}
    </div>
  );
}

function Choice({
  name, checked, onChange, title, hint,
}: {
  name: string;
  checked: boolean;
  onChange: () => void;
  title: ReactNode;
  hint?: ReactNode;
}) {
  return (
    <label
      className={`flex cursor-pointer items-start gap-3 border-2 border-black p-3 transition-[transform,box-shadow] duration-100 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-black ${
        checked ? "translate-x-[3px] translate-y-[3px] bg-black text-white" : "bg-white shadow-[3px_3px_0_#000]"
      }`}
    >
      <input type="radio" name={name} checked={checked} onChange={onChange} className="sr-only" />
      <span aria-hidden className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center border-2 ${checked ? "border-white" : "border-black"}`}>
        {checked ? <span className="h-2 w-2 bg-white" /> : null}
      </span>
      <span>
        <span className="block text-sm font-extrabold uppercase">{title}</span>
        {hint ? <span className="mt-0.5 block text-xs">{hint}</span> : null}
      </span>
    </label>
  );
}
