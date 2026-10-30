import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignupForm } from "@/components/auth/auth-forms";
import { Skeleton } from "@/components/ui/misc";
import { getCurrentUser } from "@/server/auth/session";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default function SignupPage({ searchParams }: PageProps<"/signup">) {
  return (
    <>
      <h1 className="text-2xl font-bold text-ink">Create your account</h1>
      <p className="mt-1 text-sm text-slate-600">Free for students and organizers.</p>
      <div className="mt-6">
        <Suspense fallback={<Skeleton className="h-96 w-full" />}>
          <Content searchParams={searchParams} />
        </Suspense>
      </div>
      <p className="mt-6 text-center text-sm text-slate-600">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-brand-700 hover:underline">
          Sign in
        </Link>
      </p>
    </>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/signup">["searchParams"] }) {
  const [sp, user] = await Promise.all([searchParams, getCurrentUser()]);
  if (user) redirect("/dashboard");
  return <SignupForm initialRole={sp.role === "organizer" ? "organizer" : "user"} />;
}
