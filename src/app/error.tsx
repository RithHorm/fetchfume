"use client";

import { TELEGRAM_CHAT_URL } from "@/config";
import { T } from "@/components/T";

/** Friendly page when shop data can't be loaded and no cached version exists. */
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-3xl font-extrabold"><T k="errorTitle" /></h1>
      <p className="mt-3 text-sm text-neutral-600"><T k="errorText" /></p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <button type="button" className="btn" onClick={() => reset()}><T k="tryAgain" /></button>
        <a className="btn-outline" href={TELEGRAM_CHAT_URL} target="_blank" rel="noopener noreferrer">Telegram</a>
      </div>
    </div>
  );
}
