import type { Metadata } from "next";
import Link from "next/link";
import { AppealForm } from "@/components/auth/auth-forms";
import { Container, PageHeader } from "@/components/ui/misc";

export const metadata: Metadata = { title: "Appeal a suspension or ban", description: "Ask Event Koi moderators to review a decision on your account." };

export default function AppealPage() {
  return (
    <Container className="max-w-2xl py-12">
      <PageHeader title="Appeal a decision" description="If your account was suspended or banned and you think it was a mistake, tell us. A different moderator will review it." />
      <div className="rounded-2xl border border-line bg-white p-6 shadow-xs">
        <AppealForm />
      </div>
      <div className="mt-6 space-y-2 text-sm text-slate-600">
        <p>We usually reply within 5 working days. You can have one open appeal at a time.</p>
        <p>
          Before appealing, please read our <Link href="/guidelines" className="text-brand-700 underline">Community Guidelines</Link> and{" "}
          <Link href="/terms" className="text-brand-700 underline">Terms of Service</Link>.
        </p>
      </div>
    </Container>
  );
}
