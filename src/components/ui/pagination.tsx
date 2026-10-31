import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { buildQuery } from "@/lib/utils";
import { getT } from "@/i18n/server";

/** Previous/next pagination that preserves other query params. */
export async function Pagination({
  page,
  totalPages,
  basePath,
  params = {},
}: {
  page: number;
  totalPages: number;
  basePath: string;
  params?: Record<string, string | number | undefined>;
}) {
  if (totalPages <= 1) return null;
  const { t } = await getT();
  const href = (p: number) => `${basePath}${buildQuery({ ...params, page: p > 1 ? p : undefined })}`;
  return (
    <nav aria-label={t("Pagination")} className="mt-8 flex items-center justify-center gap-3">
      {page > 1 ? (
        <Link href={href(page - 1)} className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-3 py-2 text-sm font-medium hover:bg-slate-50">
          <ChevronLeft className="size-4" aria-hidden /> {t("Previous")}
        </Link>
      ) : (
        <span className="inline-flex items-center gap-1 rounded-lg border border-line px-3 py-2 text-sm text-slate-400">
          <ChevronLeft className="size-4" aria-hidden /> {t("Previous")}
        </span>
      )}
      <span className="text-sm text-slate-600">
        {t("Page {page} of {total}", { page, total: totalPages })}
      </span>
      {page < totalPages ? (
        <Link href={href(page + 1)} className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-3 py-2 text-sm font-medium hover:bg-slate-50">
          {t("Next")} <ChevronRight className="size-4" aria-hidden />
        </Link>
      ) : (
        <span className="inline-flex items-center gap-1 rounded-lg border border-line px-3 py-2 text-sm text-slate-400">
          {t("Next")} <ChevronRight className="size-4" aria-hidden />
        </span>
      )}
    </nav>
  );
}
