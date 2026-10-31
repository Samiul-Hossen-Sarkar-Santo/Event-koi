import type { Metadata } from "next";
import { getT } from "@/i18n/server";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Handshake, Mail, Phone } from "lucide-react";
import { Badge, Card, EmptyState, PageHeader, Skeleton } from "@/components/ui/misc";
import { InquiryStatusForm } from "@/components/forms/organizer-forms";
import { requireOrganizer } from "@/server/auth/session";
import { listOrganizerInquiries } from "@/server/services/engagement";
import { formatDateTime } from "@/lib/datetime";
import { INQUIRY_STATUS_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Sponsor inquiries") };
}

export default function InquiriesPage({ searchParams }: PageProps<"/[lang]/organizer/inquiries">) {
  return (
    <>
      <PageHeader title="Sponsor inquiries" description="Companies that want to support your events. Reply to them directly by email." />
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/[lang]/organizer/inquiries">["searchParams"] }) {
  const { t, lang } = await getT();
  await connection();
  const user = await requireOrganizer("/organizer/inquiries");
  const sp = await searchParams;
  const archived = sp.tab === "archived";
  const items = await listOrganizerInquiries(user, archived);
  return (
    <>
      <nav className="mb-5 flex gap-1 border-b border-line" aria-label={t("Inquiry status")}>
        {[
          { href: "/organizer/inquiries", label: t("Active"), on: !archived },
          { href: "/organizer/inquiries?tab=archived", label: t("Archived"), on: archived },
        ].map((x) => (
          <Link key={x.href} href={x.href} aria-current={x.on ? "page" : undefined} className={cn("-mb-px border-b-2 px-4 py-2 text-sm font-medium", x.on ? "border-brand-700 text-brand-800" : "border-transparent text-slate-600 hover:text-ink")}>
            {x.label}
          </Link>
        ))}
      </nav>
      {items.length === 0 ? (
        <EmptyState icon={<Handshake className="size-8" />} title="No inquiries yet">
          Sponsors can contact you from the bottom of each event page.
        </EmptyState>
      ) : (
        <ul className="space-y-4">
          {items.map((i) => (
            <li key={i.id}>
              <Card className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-lg font-semibold text-ink">{i.company}</p>
                    <p className="text-sm text-slate-600">
                      {i.contactName} {t("· for")}{" "}
                      <Link href={i.event.slug ? `/events/${i.event.slug}` : "#"} className="text-brand-700 hover:underline">
                        {i.event.title}
                      </Link>
                    </p>
                  </div>
                  <Badge tone={i.status === "new" ? "brand" : i.status === "accepted" ? "green" : i.status === "declined" ? "red" : "slate"}>{INQUIRY_STATUS_LABELS[i.status]}</Badge>
                </div>
                <p className="mt-3 whitespace-pre-line text-slate-700">{i.message}</p>
                <div className="mt-3 flex flex-wrap gap-4 text-sm">
                  <a href={`mailto:${i.email}`} className="inline-flex items-center gap-1.5 text-brand-700 hover:underline">
                    <Mail className="size-4" aria-hidden /> {i.email}
                  </a>
                  {i.phone && (
                    <a href={`tel:${i.phone.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-1.5 text-brand-700 hover:underline">
                      <Phone className="size-4" aria-hidden /> {i.phone}
                    </a>
                  )}
                  <span className="text-slate-500">{formatDateTime(i.createdAt, lang)}</span>
                </div>
                <div className="mt-4 border-t border-line pt-4">
                  <InquiryStatusForm id={i.id} status={i.status} />
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-6 text-xs text-slate-500">
        {t("Sponsor contact details are personal data. Use them only to respond about this sponsorship, and do not share them. See our Terms of Service.")}</p>
    </>
  );
}
