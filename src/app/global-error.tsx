"use client";

/**
 * Last-resort error page (used when the root layout itself fails, e.g. the Sheet is
 * unreachable and there is no cached version yet). Must render its own <html>/<body>.
 * Plain inline styles only, so it works even if the stylesheet failed.
 */
import { TELEGRAM_CHAT_URL } from "@/config";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#fff", color: "#000" }}>
        <div style={{ maxWidth: 480, margin: "0 auto", padding: "96px 16px", textAlign: "center" }}>
          <h1 style={{ fontSize: 28, fontWeight: 800, margin: 0 }}>We&apos;ll be right back</h1>
          <p style={{ fontSize: 15, lineHeight: 1.7, color: "#525252" }}>
            The shop couldn&apos;t load right now. Please try again in a few minutes, or message us on Telegram.
          </p>
          <p lang="km" style={{ fontSize: 15, lineHeight: 1.7, color: "#525252" }}>
            ហាងមិនអាចផ្ទុកបានទេនៅពេលនេះ។ សូមព្យាយាមម្ដងទៀតក្នុងរយៈពេលប៉ុន្មាននាទី។
          </p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 32, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => reset()}
              style={{ background: "#000", color: "#fff", border: "1px solid #000", padding: "12px 24px", fontWeight: 700, fontSize: 14, cursor: "pointer" }}
            >
              Try again
            </button>
            <a
              href={TELEGRAM_CHAT_URL}
              target="_blank"
              rel="noopener noreferrer"
              style={{ border: "1px solid #000", padding: "12px 24px", fontWeight: 700, fontSize: 14, color: "#000", textDecoration: "none" }}
            >
              Telegram
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
