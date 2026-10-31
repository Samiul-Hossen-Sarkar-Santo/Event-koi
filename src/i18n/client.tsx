"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { makeT, type TFunction } from "./translate";
import type { Lang } from "./config";

const I18nContext = createContext<Lang>("en");

export function I18nProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  return <I18nContext.Provider value={lang}>{children}</I18nContext.Provider>;
}

/** Current language and translator for Client Components. */
export function useT(): { lang: Lang; t: TFunction } {
  const lang = useContext(I18nContext);
  const t = useMemo(() => makeT(lang), [lang]);
  return { lang, t };
}
