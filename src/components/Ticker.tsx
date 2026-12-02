import { Fragment, type ReactNode } from "react";

/**
 * Horizontal scrolling ticker. CSS-only (transform keyframes), so it costs almost nothing
 * on mid-range Android webviews. The second copy exists only to make the loop seamless and is
 * aria-hidden; with prefers-reduced-motion the ticker stands still and the copy is hidden.
 */
export function Ticker({
  items,
  duration = 40,
  reverse = false,
  className = "",
  itemClassName = "",
  separator = "■",
  ariaHidden = false,
}: {
  items: ReactNode[];
  /** Seconds per loop. */
  duration?: number;
  reverse?: boolean;
  className?: string;
  itemClassName?: string;
  separator?: ReactNode;
  /** Purely decorative tickers (e.g. behind the hero) are hidden from screen readers entirely. */
  ariaHidden?: boolean;
}) {
  if (items.length === 0) return null;
  const group = (hidden: boolean) => (
    <div className="ticker-group" aria-hidden={hidden ? "true" : undefined}>
      {items.map((item, i) => (
        <Fragment key={i}>
          <span className={`whitespace-nowrap px-4 ${itemClassName}`}>{item}</span>
          <span className="shrink-0 text-[0.6em]" aria-hidden="true">{separator}</span>
        </Fragment>
      ))}
    </div>
  );
  return (
    <div className={`ticker ${className}`} aria-hidden={ariaHidden ? "true" : undefined}>
      <div
        className={`ticker-track ${reverse ? "reverse" : ""}`}
        style={{ ["--ticker-duration" as string]: `${duration}s` }}
      >
        {group(false)}
        {group(true)}
      </div>
    </div>
  );
}
