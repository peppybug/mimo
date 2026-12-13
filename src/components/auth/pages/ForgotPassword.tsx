"use client";

import { useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { MailCheck } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useCooldown } from "@/components/auth/CheckEmail";
import { Alert, AuthShell, Field, NotConfigured, Submit, TextLink } from "@/components/auth/ui";
import { authMessage, checkEmail } from "@/lib/auth/errors";
import { siteUrl } from "@/lib/auth/redirect";
import { supabase } from "@/lib/supabase";

/**
 * Step 1 of password recovery. The answer is the same whether or not the address has an account,
 * so this page can't be used to find out who uses MIMO.
 */
export function ForgotPassword() {
  const { status } = useAuth();
  const params = useSearchParams();
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const [left, cool] = useCooldown();

  if (status === "unconfigured") return <NotConfigured />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    const err = checkEmail(email);
    setError(err);
    setFormError(null);
    if (err) return document.getElementById("fp-email")?.focus();
    setBusy(true);
    const { error } = await supabase().auth.resetPasswordForEmail(email.trim(), { redirectTo: siteUrl("/auth/confirm/") });
    setBusy(false);
    if (error) return setFormError(authMessage(error));
    cool(60);
    setSent(email.trim());
  }

  return (
    <AuthShell
      title={sent ? "Check your inbox" : "Forgot your password?"}
      intro={sent ? undefined : "No problem. Enter the email you use for MIMO and we'll send you a link to choose a new one."}
      who="moon"
      mood={sent ? "happy" : "thinking"}
      aside="It happens to the best of us."
    >
      {sent ? (
        <div>
          <div className="flex items-start gap-4 rounded-[28px] bg-lav p-5 sm:p-6" role="status">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-lime">
              <MailCheck className="size-6" aria-hidden />
            </span>
            <p className="text-ink-2">
              If there&apos;s a MIMO account for <strong className="break-all text-ink">{sent}</strong>, a link to reset the password is on its
              way. It works once and expires in an hour.
            </p>
          </div>
          <Alert className="mt-6">{formError}</Alert>
          <div className="mt-8 flex flex-col gap-2 text-ink-2">
            <button
              type="button"
              onClick={(e) => submit(e as unknown as FormEvent)}
              disabled={left > 0 || busy}
              className="min-h-11 self-start font-semibold text-purple-deep underline decoration-2 underline-offset-4 hover:text-ink disabled:cursor-not-allowed disabled:text-ink-3 disabled:no-underline"
            >
              {busy ? "Sending…" : left > 0 ? `Send it again in ${left}s` : "Send it again"}
            </button>
            <p>
              Remembered it? <TextLink href="/signin/">Back to sign in</TextLink>
            </p>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-5">
          <Field id="fp-email" label="Email" type="email" autoComplete="email" inputMode="email" maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} error={error} />
          <Alert>{formError}</Alert>
          <Submit busy={busy}>Send reset link</Submit>
          <p className="text-ink-2">
            Remembered it? <TextLink href="/signin/">Back to sign in</TextLink>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
