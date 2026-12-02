import type { ReactNode } from "react";
import type { Label } from "@/i18n/labels";
import { L } from "./T";

/** Numbered section header: "02 /" in mono above a huge heading, between thick rules. */
export function SectionHeader({
  number,
  title,
  id,
  aside,
  as: Tag = "h2",
}: {
  /** Section number ("02 /"); omit on standalone pages. */
  number?: number;
  title: Label;
  id?: string;
  aside?: ReactNode;
  as?: "h1" | "h2";
}) {
  return (
    <div className="border-b-[3px] border-black">
      <div className="mx-auto flex max-w-7xl items-end justify-between gap-4 px-4 pb-4 pt-8 sm:px-6 sm:pt-12">
        <div className="min-w-0">
          <p className="mono text-xs font-bold" aria-hidden>
            {number ? `${String(number).padStart(2, "0")} /` : "FetchFume /"}
          </p>
          <Tag id={id} className="display mt-2 text-[2.75rem] sm:text-7xl lg:text-8xl">
            <L label={title} />
          </Tag>
        </div>
        {aside ? <div className="shrink-0 pb-1">{aside}</div> : null}
      </div>
    </div>
  );
}
