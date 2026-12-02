import Image from "next/image";
import { isSafeImageFilename } from "@/lib/safe";
import { FMark } from "./FMark";
import { T } from "./T";

/**
 * Product photo from /public/products, or a clean placeholder.
 * The parent must be `position: relative` with a fixed aspect ratio.
 */
export function ProductImage({
  photo,
  alt,
  sizes,
  priority = false,
  muted = false,
  showLabel = true,
}: {
  photo: string | null;
  alt: string;
  sizes: string;
  priority?: boolean;
  muted?: boolean;
  showLabel?: boolean;
}) {
  // Re-check here as defense in depth: only plain filenames ever reach the URL.
  if (photo && isSafeImageFilename(photo)) {
    return (
      <Image
        src={`/products/${photo}`}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        className={`object-cover transition duration-500 ${muted ? "opacity-40 grayscale" : ""}`}
      />
    );
  }
  return (
    <div className={`absolute inset-0 flex flex-col items-center justify-center gap-3 bg-white ${muted ? "text-[var(--muted)]" : "text-black"}`}>
      <FMark className="h-1/4 max-h-24 w-auto" />
      {showLabel ? (
        <span className="mono px-2 text-center text-[11px] font-bold uppercase">
          <T k="noPhoto" />
        </span>
      ) : null}
      <span className="sr-only">{alt}</span>
    </div>
  );
}
