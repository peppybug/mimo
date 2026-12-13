"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { CheckEmail } from "@/components/auth/CheckEmail";
import { Alert, AuthShell, Divider, Field, GoogleButton, Loading, NotConfigured, PasswordField, Submit, TextLink } from "@/components/auth/ui";
import { authMessage, checkEmail } from "@/lib/auth/errors";
import { safeNext, siteUrl } from "@/lib/auth/redirect";
import { googleEnabled, supabase } from "@/lib/supabase";

/** Starts Google sign-in. Supabase redirects to Google, then back to /auth/callback/. Returns an error message on failure. */
export async function signInWithGoogle(next: string): Promise<string | null> {
  const { error } = await supabase().auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: siteUrl(`/auth/callback/?next=${encodeURIComponent(next)}`) },
  });
  return error ? authMessage(error, "Google sign-in isn't available right now.") : null;
}

const NOTICES: Record<string, { tone: "success" | "info"; text: string }> = {
  "password-updated": { tone: "success", text: "Your password has been updated. Sign in with your new password." },
  "signed-out": { tone: "info", text: "You've been signed out." },
  "session-expired": { tone: "info", text: "Please sign in to continue." },
  verified: { tone: "success", text: "Your email is confirmed. Sign in to continue." },
};

export function SignIn() {
  const { status } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const notice = NOTICES[params.get("notice") ?? ""];

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"email" | "google" | null>(null);
  const [unconfirmed, setUnconfirmed] = useState<string | null>(null);

  useEffect(() => {
    if (status === "signedIn") router.replace(next);
  }, [status, next, router]);

  if (status === "unconfigured") return <NotConfigured />;
  if (status !== "signedOut") return <Loading />;

  if (unconfirmed)
    return (
      <AuthShell title="Confirm your email first" intro="You're nearly there. Your account just needs its email confirmed." who="pebble" mood="hi">
        <CheckEmail email={unconfirmed} next={next} startCooldown={false} />
      </AuthShell>
    );

  async function submit(e: FormEvent) {
    e.preventDefault();
    const errs = { email: checkEmail(email) ?? undefined, password: password ? undefined : "Enter your password." };
    setErrors(errs);
    setFormError(null);
    if (errs.email) return document.getElementById("si-email")?.focus();
    if (errs.password) return document.getElementById("si-password")?.focus();

    setBusy("email");
    const { error } = await supabase().auth.signInWithPassword({ email: email.trim(), password });
    setBusy(null);
    if (error) {
      if (error.code === "email_not_confirmed") return setUnconfirmed(email.trim());
      setPassword("");
      return setFormError(authMessage(error));
    }
    router.replace(next);
  }

  async function google() {
    setBusy("google");
    const err = await signInWithGoogle(next);
    if (err) {
      setBusy(null);
      setFormError(err);
    }
  }

  const forgotHref = `/forgot-password/${email && !checkEmail(email) ? `?email=${encodeURIComponent(email.trim())}` : ""}`;

  return (
    <AuthShell
      title="Welcome back"
      intro={<>New to MIMO? <TextLink href={`/signup/${params.get("next") ? `?next=${encodeURIComponent(next)}` : ""}`}>Create a free account</TextLink></>}
      who="mimo"
      mood="hi"
      aside="Good to see you again."
    >
      {notice && (
        <Alert tone={notice.tone} className="mb-6">
          {notice.text}
        </Alert>
      )}

      {googleEnabled && (
        <>
          <GoogleButton onClick={google} busy={busy === "google"} />
          <Divider>or sign in with email</Divider>
        </>
      )}

      <form onSubmit={submit} noValidate className="space-y-5">
        <Field id="si-email" label="Email" type="email" autoComplete="email" inputMode="email" maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
        <div>
          <PasswordField id="si-password" label="Password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />
          <Link href={forgotHref} className="mt-2 inline-flex min-h-11 items-center font-semibold text-purple-deep underline decoration-2 underline-offset-4 hover:text-ink">
            Forgot your password?
          </Link>
        </div>
        <Alert>{formError}</Alert>
        <Submit busy={busy === "email"}>Sign in</Submit>
      </form>
    </AuthShell>
  );
}
