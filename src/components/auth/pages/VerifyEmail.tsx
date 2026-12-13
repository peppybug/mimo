"use client";

import { useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { CheckEmail } from "@/components/auth/CheckEmail";
import { Alert, AuthShell, Field, NotConfigured, Submit, TextLink } from "@/components/auth/ui";
import { authMessage, checkEmail } from "@/lib/auth/errors";
import { siteUrl } from "@/lib/auth/redirect";
import { supabase } from "@/lib/supabase";

/** "Verification required": resend the confirmation email, or enter the code. Also where expired links send people. */
export function VerifyEmail() {
  const { status } = useAuth();
  const params = useSearchParams();
  const expired = params.get("reason") === "expired";
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<string | null>(null);

  if (status === "unconfigured") return <NotConfigured />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    const err = checkEmail(email);
    setError(err);
    setFormError(null);
    if (err) return document.getElementById("ve-email")?.focus();
    setBusy(true);
    const { error } = await supabase().auth.resend({ type: "signup", email: email.trim(), options: { emailRedirectTo: siteUrl("/auth/confirm/") } });
    setBusy(false);
    if (error) return setFormError(authMessage(error));
    setSent(email.trim());
  }

  return (
    <AuthShell
      title={expired ? "That link has expired" : "Confirm your email"}
      intro={sent ? undefined : expired ? "Confirmation links work once and expire after an hour. Get a fresh one below." : "Your account needs a confirmed email before you can sign in."}
      who="pebble"
      mood={expired ? "surprised" : "hi"}
      aside="Just making sure it's really you."
    >
      {sent ? (
        <CheckEmail email={sent} />
      ) : (
        <form onSubmit={submit} noValidate className="space-y-5">
          <Field id="ve-email" label="Email" type="email" autoComplete="email" inputMode="email" maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} error={error} />
          <Alert>{formError}</Alert>
          <Submit busy={busy}>Send a new confirmation link</Submit>
          <p className="text-ink-2">
            Already confirmed? <TextLink href="/signin/">Sign in</TextLink>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
