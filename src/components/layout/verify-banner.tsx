import { MailWarning } from "lucide-react";
import { getCurrentUser } from "@/server/auth/session";
import { Container } from "@/components/ui/misc";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { resendVerificationAction } from "@/actions/auth";

/** Reminds signed-in users with an unconfirmed email to confirm it. */
export async function VerifyBanner() {
  const user = await getCurrentUser();
  if (!user || user.emailVerified) return null;
  return (
    <div className="border-b border-amber-200 bg-amber-50">
      <Container className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm text-amber-900">
        <p className="flex items-center gap-2">
          <MailWarning className="size-4 shrink-0" aria-hidden />
          <span>
            Please confirm your email (<strong>{user.email}</strong>) to post events and ask questions.
          </span>
        </p>
        <ActionForm action={resendVerificationAction} className="flex items-center gap-3 [&>div]:mb-0 [&>div]:py-1">
          <SubmitButton variant="outline" size="sm" pendingText="Sending…">
            Resend link
          </SubmitButton>
        </ActionForm>
      </Container>
    </div>
  );
}
