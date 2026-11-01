"use client";

import { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { useT } from "@/i18n/client";

/** Shows short success messages from forms, even when the form itself disappears after saving. */
export function Toaster() {
  const [msg, setMsg] = useState<string | null>(null);
  const { t } = useT();
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onToast = (e: Event) => {
      setMsg((e as CustomEvent<string>).detail);
      clearTimeout(timer);
      timer = setTimeout(() => setMsg(null), 4000);
    };
    window.addEventListener("ek:toast", onToast);
    return () => {
      window.removeEventListener("ek:toast", onToast);
      clearTimeout(timer);
    };
  }, []);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
      {msg && (
        <div role="status" className="pointer-events-auto flex items-center gap-2 rounded-full bg-night px-5 py-3 text-sm font-semibold text-white shadow-[0_16px_40px_-12px_rgb(14_26_22_/_0.5)]">
          <CheckCircle2 className="size-4 text-gold" aria-hidden />
          {t(msg)}
        </div>
      )}
    </div>
  );
}

export function toast(message: string) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("ek:toast", { detail: message }));
}
