import { LogoMark } from "@/components/layout/logo";
import { getT } from "@/i18n/server";

export default async function AuthLayout({ children }: LayoutProps<"/[lang]">) {
  const { t } = await getT();
  return (
    <div className="mx-auto grid w-full max-w-[1320px] gap-6 px-4 py-10 sm:px-8 sm:py-14 lg:grid-cols-2 lg:gap-8">
      <div className="rounded-card bg-surface p-6 sm:p-10 lg:p-12">
        <div className="mx-auto w-full max-w-md">{children}</div>
      </div>
      <aside
        data-header-tone="koi"
        className="relative hidden min-h-[36rem] flex-col justify-between overflow-hidden rounded-card bg-koi-field p-10 text-koi-field-ink lg:flex"
      >
        <p className="font-display text-[5.5rem]">
          <span className="text-white">{t("Never miss")}</span>
          <br />
          {t("a deadline.")}
        </p>
        <p className="relative z-[1] max-w-xs text-lg font-medium">{t("Save events, keep every deadline in one place, and ask organizers anything.")}</p>
        <LogoMark variant="tile" className="swim absolute -bottom-16 -right-12 size-[26rem] rotate-12" />
      </aside>
    </div>
  );
}
