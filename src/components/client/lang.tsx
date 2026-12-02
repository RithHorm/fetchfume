"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_LANG } from "@/config";
import { t, type MessageKey, type Vars } from "@/i18n";
import type { Lang } from "@/lib/types";
import { STORAGE_KEYS, storageSet } from "./storage";

const EVENT = "ff-lang-change";

function read(): Lang {
  const v = document.documentElement.getAttribute("data-lang");
  return v === "km" || v === "en" ? v : DEFAULT_LANG;
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}

/** Current language, for strings that can't be bilingual markup (placeholders, aria-labels, <option>). */
export function useLang(): Lang {
  return useSyncExternalStore(subscribe, read, () => DEFAULT_LANG);
}

export function useT() {
  const lang = useLang();
  return (key: MessageKey, vars?: Vars) => t(lang, key, vars);
}

export function setLang(lang: Lang) {
  const d = document.documentElement;
  d.setAttribute("lang", lang);
  d.setAttribute("data-lang", lang);
  storageSet(STORAGE_KEYS.lang, lang); // may fail silently; language still switches for this visit
  window.dispatchEvent(new Event(EVENT));
}
