"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Button, ButtonLink } from "@/components/ui/button";
import { useT } from "@/i18n/client";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const { t } = useT();
  useEffect(() => {
    console.error(error);
  }, [error]);
  const digest = error instanceof Error && "digest" in error ? String((error as Error & { digest?: string }).digest ?? "") : "";
  return (
    <Container className="flex flex-col items-center py-24 text-center">
      <AlertTriangle className="size-12 text-amber-500" aria-hidden />
      <h1 className="mt-4 text-3xl font-extrabold text-ink">{t("Something went wrong")}</h1>
      <p className="mt-2 max-w-md text-slate-600">{t("Sorry about that. Please try again. If it keeps happening, let us know.")}</p>
      {digest && <p className="mt-2 font-mono text-xs text-slate-400">{t("Reference:")}{" "}{digest}</p>}
      <div className="mt-6 flex gap-3">
        <Button onClick={() => retry()}>{t("Try again")}</Button>
        <ButtonLink href="/" variant="outline">
          Home
        </ButtonLink>
      </div>
    </Container>
  );
}
