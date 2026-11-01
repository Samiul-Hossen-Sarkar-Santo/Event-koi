import Form from "next/form";
import Link from "next/link";
import { Search } from "lucide-react";
import type { CategoryDTO } from "@/lib/types";
import type { BrowseInput } from "@/server/validation";
import { EVENT_MODE_LABELS, EVENT_MODES, SORT_LABELS, SORTS, WHEN_FILTERS, WHEN_LABELS } from "@/lib/constants";
import { controlClass } from "@/components/ui/styles";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getT } from "@/i18n/server";

/** Search and filter bar. A plain GET form, so it works without JavaScript. */
export async function EventFilters({ input, categories }: { input: BrowseInput; categories: CategoryDTO[] }) {
  const { t } = await getT();
  const hasFilters = Boolean(input.q || input.category || input.mode || (input.when && input.when !== "upcoming") || input.sort || input.open);
  return (
    <Form action="/events" className="rounded-card bg-surface p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">{t("Search events")}</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden />
          <input
            type="search"
            name="q"
            defaultValue={input.q ?? ""}
            placeholder={t("Search hackathons, quizzes, olympiads, venues…")}
            maxLength={100}
            className="block h-14 w-full rounded-full border-2 border-line bg-surface pl-12 pr-4 text-base text-ink placeholder:text-slate-500 transition-colors hover:border-ink/30 focus:border-ink focus:outline-none"
          />
        </label>
        <button type="submit" className={buttonClass("primary", "lg")}>
          {t("Search")}
        </button>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Select name="category" label={t("Category")} value={input.category} options={[{ value: "", label: t("All categories") }, ...categories.map((c) => ({ value: c.slug, label: t(c.name) }))]} />
        <Select name="when" label={t("When")} value={input.when ?? "upcoming"} options={WHEN_FILTERS.map((w) => ({ value: w, label: t(WHEN_LABELS[w]) }))} />
        <Select name="mode" label={t("Format")} value={input.mode} options={[{ value: "", label: t("Any format") }, ...EVENT_MODES.map((m) => ({ value: m, label: t(EVENT_MODE_LABELS[m]) }))]} />
        <Select name="sort" label={t("Sort by")} value={input.sort} options={[{ value: "", label: input.q ? t("Best match") : t("Default") }, ...SORTS.map((s) => ({ value: s, label: t(SORT_LABELS[s]) }))]} />
        <label className="flex h-[2.875rem] cursor-pointer items-center gap-2 self-end rounded-full border-2 border-line px-4 text-sm font-semibold text-ink hover:border-ink/30">
          <input type="checkbox" name="open" value="1" defaultChecked={input.open === "1"} className="size-4 accent-brand-600" />
          {t("Registration open")}
        </label>
      </div>
      {hasFilters && (
        <div className="mt-3 text-right">
          <Link href="/events" className="text-sm font-semibold text-brand-700 underline-offset-4 hover:underline">
            {t("Clear all filters")}
          </Link>
        </div>
      )}
    </Form>
  );
}

function Select({ name, label, value, options }: { name: string; label: string; value?: string; options: { value: string; label: string }[] }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold text-muted">{label}</span>
      <select name={name} defaultValue={value ?? ""} className={cn(controlClass, "border-line")}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
