"use client";

import { useT } from "@/i18n/client";

/** Translates an English key where the language is only known on the client (shared server/client components). */
export function Tx({ text }: { text: string }) {
  const { t } = useT();
  return <>{t(text)}</>;
}
