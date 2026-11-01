"use client";

import { useEffect } from "react";
import { LogoMark } from "@/components/layout/logo";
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
      <LogoMark variant="plain" className="swim size-28 rotate-180" />
      <h1 className="font-display mt-6 text-[3rem] text-ink sm:text-[4.5rem]">{t("Something went wrong")}</h1>
      <p className="mt-3 max-w-md text-lg text-ink">{t("Sorry about that. Please try again. If it keeps happening, let us know.")}</p>
      {digest && <p className="mt-2 font-mono text-sm text-muted">{t("Reference:")}{" "}{digest}</p>}
      <div className="mt-8 flex gap-3">
        <Button onClick={() => retry()}>{t("Try again")}</Button>
        <ButtonLink href="/" variant="outline">
          Home
        </ButtonLink>
      </div>
    </Container>
  );
}
