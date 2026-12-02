/**
 * Copy text to the clipboard. Tries the modern API first, then the legacy
 * execCommand fallback (works in some in-app webviews that block the modern API).
 * Resolves false instead of throwing; callers then show a manual-copy box.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      const ok = await Promise.race([
        navigator.clipboard.writeText(text).then(() => true),
        new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 2000)),
      ]);
      if (ok) return true;
    }
  } catch {
    /* fall through to the legacy method */
  }
  return legacyCopy(text);
}

function legacyCopy(text: string): boolean {
  let ta: HTMLTextAreaElement | null = null;
  try {
    ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "0";
    ta.style.left = "0";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, text.length);
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    if (ta) ta.remove();
  }
}
