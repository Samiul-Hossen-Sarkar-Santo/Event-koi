import type { Metadata } from "next";
import Link from "next/link";
import { Mail } from "lucide-react";
import { Container, PageHeader } from "@/components/ui/misc";
import { ContactForm } from "@/components/forms/contact-form";
import { publicSettings } from "@/server/env";

export const metadata: Metadata = { title: "Contact", description: "Get in touch with the Event Koi team." };

export default function ContactPage() {
  const { contactEmail, operatorName, operatorLocation } = publicSettings();
  return (
    <Container className="max-w-4xl py-12">
      <PageHeader title="Contact us" description="Questions, feedback, partnership ideas, privacy requests or legal notices." />
      <div className="grid gap-8 md:grid-cols-[1fr_260px]">
        <div className="rounded-2xl border border-line bg-white p-6 shadow-xs">
          <ContactForm />
        </div>
        <aside className="space-y-5 text-sm text-slate-700">
          <div>
            <p className="font-semibold text-ink">Email</p>
            <a href={`mailto:${contactEmail}`} className="mt-1 inline-flex items-center gap-1.5 text-brand-700 hover:underline">
              <Mail className="size-4" aria-hidden /> {contactEmail}
            </a>
          </div>
          <div>
            <p className="font-semibold text-ink">Operated by</p>
            <p className="mt-1">
              {operatorName}
              <br />
              {operatorLocation}
            </p>
          </div>
          <div>
            <p className="font-semibold text-ink">Before you write</p>
            <ul className="mt-1 list-disc space-y-1 pl-4">
              <li>
                Questions about a specific event go to its organizer. Use &ldquo;Ask a question&rdquo; on the event page.
              </li>
              <li>
                To report a listing, use &ldquo;Report this event&rdquo;.
              </li>
              <li>
                Copyright complaints: see <Link href="/copyright" className="underline">this page</Link>.
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </Container>
  );
}
