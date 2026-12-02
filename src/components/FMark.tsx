/** Geometric "F" mark used for placeholders (the real logo lives in /public/logo.png). */
export function FMark({ className = "", title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
      {title ? <title>{title}</title> : null}
      <path d="M10 6h28v9H20v6h15v9H20v12H10z" fill="currentColor" />
    </svg>
  );
}
