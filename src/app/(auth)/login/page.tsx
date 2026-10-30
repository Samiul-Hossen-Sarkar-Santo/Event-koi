import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/auth-forms";
import { Alert, Skeleton } from "@/components/ui/misc";
import { getCurrentUser } from "@/server/auth/session";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <>
      <h1 className="text-2xl font-bold text-ink">Welcome back</h1>
      <p className="mt-1 text-sm text-slate-600">Sign in to save events, ask organizers questions and manage your events.</p>
      <div className="mt-6">
        <Suspense fallback={<Skeleton className="h-64 w-full" />}>
          <Content searchParams={searchParams} />
        </Suspense>
      </div>
      <p className="mt-6 text-center text-sm text-slate-600">
        New to Event Koi?{" "}
        <Link href="/signup" className="font-semibold text-brand-700 hover:underline">
          Create an account
        </Link>
      </p>
    </>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const [sp, user] = await Promise.all([searchParams, getCurrentUser()]);
  const next = typeof sp.next === "string" && sp.next.startsWith("/") && !sp.next.startsWith("//") ? sp.next : undefined;
  if (user) redirect(next ?? "/dashboard");
  return (
    <div className="space-y-4">
      {sp.reset === "1" && <Alert kind="success">Your password was changed. Sign in with your new password.</Alert>}
      {sp.verified === "1" && <Alert kind="success">Email confirmed. Please sign in.</Alert>}
      {next && !sp.reset && <Alert kind="info">Please sign in to continue.</Alert>}
      <LoginForm next={next} />
    </div>
  );
}
