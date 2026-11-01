import { Container } from "@/components/ui/misc";
import { ButtonLink } from "@/components/ui/button";
import { LogoMark } from "@/components/layout/logo";
import { getT } from "@/i18n/server";

export default async function NotFound() {
  const { t } = await getT();
  return (
    <section data-header-tone="koi" className="overflow-hidden bg-koi-field text-koi-field-ink">
      <Container className="grid items-center gap-10 py-16 sm:py-24 lg:grid-cols-12">
        <div className="enter lg:col-span-7">
          <p aria-hidden className="font-display text-[34vw] leading-[0.8] text-white sm:text-[14rem]">
            404
          </p>
          <h1 className="font-display mt-4 text-[3rem] sm:text-[4.5rem]">{t("This one swam away")}</h1>
          <p className="mt-4 max-w-md text-xl leading-snug">{t("This page does not exist, or the event was removed or is no longer public.")}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/events" size="lg" variant="ink">
              Browse events
            </ButtonLink>
            <ButtonLink href="/" size="lg" variant="inkOutline">
              Home
            </ButtonLink>
          </div>
        </div>
        <div className="flex justify-center lg:col-span-5">
          <LogoMark variant="tile" className="swim size-64 rotate-12 sm:size-96" />
        </div>
      </Container>
    </section>
  );
}
