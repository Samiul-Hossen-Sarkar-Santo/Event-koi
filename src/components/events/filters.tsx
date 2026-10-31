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
    <Form action="/events" className="rounded-xl border border-line bg-surface p-4 shadow-xs">
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">{t("Search events")}</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <input
            type="search"
            name="q"
            defaultValue={input.q ?? ""}
            placeholder={t("Search hackathons, quizzes, olympiads, venues…")}
            maxLength={100}
            className={cn(controlClass, "border-line pl-9")}
          />
        </label>
        <button type="submit" className={buttonClass("primary", "md")}>
          {t("Search")}
        </button>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Select name="category" label={t("Category")} value={input.category} options={[{ value: "", label: t("All categories") }, ...categories.map((c) => ({ value: c.slug, label: t(c.name) }))]} />
        <Select name="when" label={t("When")} value={input.when ?? "upcoming"} options={WHEN_FILTERS.map((w) => ({ value: w, label: t(WHEN_LABELS[w]) }))} />
        <Select name="mode" label={t("Format")} value={input.mode} options={[{ value: "", label: t("Any format") }, ...EVENT_MODES.map((m) => ({ value: m, label: t(EVENT_MODE_LABELS[m]) }))]} />
        <Select name="sort" label={t("Sort by")} value={input.sort} options={[{ value: "", label: input.q ? t("Best match") : t("Default") }, ...SORTS.map((s) => ({ value: s, label: t(SORT_LABELS[s]) }))]} />
        <label className="flex items-center gap-2 self-end rounded-lg border border-line px-3 py-2 text-sm text-slate-700">
          <input type="checkbox" name="open" value="1" defaultChecked={input.open === "1"} className="size-4 accent-brand-700" />
          {t("Registration open")}
        </label>
      </div>
      {hasFilters && (
        <div className="mt-3 text-right">
          <Link href="/events" className="text-sm font-medium text-brand-700 hover:underline">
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
      <span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>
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
