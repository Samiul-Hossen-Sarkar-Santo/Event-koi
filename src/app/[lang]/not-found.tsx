import { SearchX } from "lucide-react";
import { Container } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { getT } from "@/i18n/server";

export default async function NotFound() {
  const { t } = await getT();
  return (
    <Container className="flex flex-col items-center py-24 text-center">
      <SearchX className="size-12 text-slate-400" aria-hidden />
      <h1 className="mt-4 text-3xl font-extrabold text-ink">{t("Page not found")}</h1>
      <p className="mt-2 max-w-md text-slate-600">{t("This page does not exist, or the event was removed or is no longer public.")}</p>
      <div className="mt-6 flex gap-3">
        <ButtonLink href="/events">Browse events</ButtonLink>
        <ButtonLink href="/" variant="outline">
          Home
        </ButtonLink>
      </div>
    </Container>
  );
}
