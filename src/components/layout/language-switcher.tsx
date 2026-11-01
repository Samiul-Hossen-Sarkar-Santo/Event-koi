"use client";

import { useTransition } from "react";
import { Languages } from "lucide-react";
import { Dropdown } from "@/components/ui/dropdown";
import { useT } from "@/i18n/client";
import { LANG_NAMES, LOCALES, type Lang } from "@/i18n/config";
import { setLanguageAction } from "@/actions/language";
import { cn } from "@/lib/utils";

export function LanguageSwitcher() {
  const { lang, t } = useT();
  const [pending, start] = useTransition();
  function choose(next: Lang) {
    if (next === lang) return;
    start(async () => {
      await setLanguageAction(next);
      // Full reload so every cached page is fetched again in the new language.
      window.location.reload();
    });
  }
  return (
    <Dropdown
      summaryLabel={t("Language")}
      summaryClassName={cn("press hdr-link flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold", pending && "opacity-60")}
      panelClassName="w-40"
      summary={
        <>
          <Languages className="size-4" aria-hidden />
          <span>{lang === "bn" ? "বাং" : "EN"}</span>
        </>
      }
    >
      <div role="menu" aria-label={t("Language")}>
        {LOCALES.map((l) => (
          <button
            key={l}
            type="button"
            role="menuitemradio"
            aria-checked={l === lang}
            lang={l}
            onClick={() => choose(l)}
            className={cn("flex w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-sunk", l === lang ? "font-semibold text-brand-700" : "text-slate-700")}
          >
            {LANG_NAMES[l]}
          </button>
        ))}
      </div>
    </Dropdown>
  );
}
