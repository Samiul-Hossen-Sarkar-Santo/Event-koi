import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/auth/auth-forms";
import { Alert, Skeleton } from "@/components/ui/misc";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false }, referrer: "no-referrer" };

export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <>
      <h1 className="text-2xl font-bold text-ink">Choose a new password</h1>
      <p className="mt-1 text-sm text-slate-600">After this, you will be signed out of all devices.</p>
      <div className="mt-6">
        <Suspense fallback={<Skeleton className="h-48 w-full" />}>
          <Content searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/reset-password">["searchParams"] }) {
  const sp = await searchParams;
  const token = typeof sp.token === "string" ? sp.token : "";
  if (!token) {
    return (
      <Alert kind="error" title="This link is incomplete">
        Open the link from your email again, or{" "}
        <Link href="/forgot-password" className="underline">
          request a new one
        </Link>
        .
      </Alert>
    );
  }
  return <ResetPasswordForm token={token} />;
}
