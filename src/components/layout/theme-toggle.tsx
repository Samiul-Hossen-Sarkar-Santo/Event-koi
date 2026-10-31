"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { Dropdown } from "@/components/ui/dropdown";
import { useT } from "@/i18n/client";
import { THEME_KEY, type ThemeChoice } from "./theme";
import { cn } from "@/lib/utils";

function apply(choice: ThemeChoice) {
  const dark = choice === "dark" || (choice === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
}

const CHANGE_EVENT = "ek-theme-change";

function readChoice(): ThemeChoice {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark" || saved === "system") return saved;
  } catch {
    /* storage blocked */
  }
  return "system";
}

function subscribe(onChange: () => void) {
  // Other tabs fire "storage"; this tab fires our own event.
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

export function ThemeToggle() {
  const { t } = useT();
  const choice = useSyncExternalStore(subscribe, readChoice, () => "system" as ThemeChoice);

  // Keep the page in step when the choice changes in another tab.
  useEffect(() => {
    apply(choice);
  }, [choice]);

  // Follow the operating system while "system" is selected.
  useEffect(() => {
    if (choice !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => apply("system");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [choice]);

  function select(next: ThemeChoice) {
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      /* storage blocked */
    }
    apply(next);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }

  const options: { value: ThemeChoice; label: string; Icon: typeof Sun }[] = [
    { value: "light", label: t("Light"), Icon: Sun },
    { value: "dark", label: t("Dark"), Icon: Moon },
    { value: "system", label: t("System"), Icon: Monitor },
  ];

  return (
    <Dropdown
      summaryLabel={t("Theme")}
      summaryClassName="flex size-10 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100"
      panelClassName="w-40"
      summary={
        <>
          <Sun className="size-5 dark:hidden" aria-hidden />
          <Moon className="hidden size-5 dark:block" aria-hidden />
        </>
      }
    >
      <div role="menu" aria-label={t("Theme")}>
        {options.map(({ value, label, Icon }) => (
          <button
            key={value}
            type="button"
            role="menuitemradio"
            aria-checked={choice === value}
            onClick={() => select(value)}
            className={cn(
              "flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm hover:bg-slate-100",
              choice === value ? "font-semibold text-brand-700" : "text-slate-700",
            )}
          >
            <Icon className="size-4" aria-hidden /> {label}
          </button>
        ))}
      </div>
    </Dropdown>
  );
}
