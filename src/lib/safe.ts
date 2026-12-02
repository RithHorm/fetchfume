/**
 * Small, pure safety helpers used for Sheet data and customer input.
 * No browser or Node APIs, so they run anywhere (and are unit-tested).
 */

const IMAGE_FILENAME = /^[A-Za-z0-9_-][A-Za-z0-9._-]{0,99}\.(?:jpe?g|png|webp|avif)$/i;

/**
 * A photo/banner filename is accepted only if it is a plain file name:
 * letters, numbers, dash, underscore and dot, an image extension, no "/" or "..".
 */
export function isSafeImageFilename(name: string): boolean {
  if (!IMAGE_FILENAME.test(name)) return false;
  if (name.includes("..")) return false;
  return true;
}

export function safeImageFilename(raw: string | undefined | null): string | null {
  const name = (raw ?? "").trim();
  if (!name) return null;
  return isSafeImageFilename(name) ? name : null;
}

const INTERNAL_LINK = /^\/(?![/\\])[A-Za-z0-9\-._~/?=&%,+#]*$/;

/**
 * Only same-site paths like "/?tag=sale" or "/product/x" are allowed.
 * Rejects external URLs, protocol-relative "//host", backslashes, "javascript:" and whitespace.
 */
export function safeInternalLink(raw: string | undefined | null): string | null {
  const link = (raw ?? "").trim();
  if (!link || link.length > 200) return null;
  if (!INTERNAL_LINK.test(link)) return null;
  return link;
}

// C0/C1 control characters except tab (\t) and newline (\n), plus Unicode bidi overrides
// (used to visually disguise text) and the BOM.
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F‪-‮⁦-⁩﻿]/g;

/** Single-line customer text: strip control chars, collapse whitespace, trim, cap length. */
export function cleanLine(input: string, maxLength: number): string {
  return input
    .replace(/\r\n?|\n|\t/g, " ")
    .replace(CONTROL_CHARS, "")
    .replace(/ {2,}/g, " ")
    .trim()
    .slice(0, maxLength);
}

/** Multi-line customer text (address/notes): keeps line breaks, max 2 blank lines in a row. */
export function cleanMultiline(input: string, maxLength: number): string {
  return input
    .replace(/\r\n?/g, "\n")
    .replace(/\t/g, " ")
    .replace(CONTROL_CHARS, "")
    .replace(/[ ]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, maxLength);
}
