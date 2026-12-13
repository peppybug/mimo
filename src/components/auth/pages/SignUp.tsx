"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Check } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { CheckEmail } from "@/components/auth/CheckEmail";
import { Alert, AuthShell, Divider, Field, GoogleButton, Loading, NotConfigured, PasswordField, Submit, TextLink } from "@/components/auth/ui";
import { authMessage, checkEmail, checkPassword } from "@/lib/auth/errors";
import { safeNext, siteUrl } from "@/lib/auth/redirect";
import { googleEnabled, supabase } from "@/lib/supabase";
import { signInWithGoogle } from "./SignIn";

type Errors = Partial<Record<"email" | "password" | "confirm" | "agree", string>>;

export function SignUp() {
  const { status } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"), "/account/?welcome=1");
  const plan = params.get("plan");
  const paidPlan = plan === "plus" || plan === "pro" ? (plan === "plus" ? "MIMO Plus" : "MIMO Pro") : null;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"email" | "google" | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  useEffect(() => {
    if (status === "signedIn" && !sentTo) router.replace(next);
  }, [status, sentTo, next, router]);

  if (status === "unconfigured") return <NotConfigured />;
  if (status === "loading" || (status === "signedIn" && !sentTo)) return <Loading />;

  if (sentTo)
    return (
      <AuthShell title="Almost there!" intro="One quick step and your account is ready." who="mimo" mood="happy" aside="See you in a second.">
        <CheckEmail email={sentTo} next={next} />
        <p className="mt-6 text-[0.9375rem] text-ink-3">
          Already have a MIMO account with this email? Then no new email will arrive: <TextLink href="/signin/">sign in</TextLink> or{" "}
          <TextLink href="/forgot-password/">reset your password</TextLink> instead.
        </p>
      </AuthShell>
    );

  async function submit(e: FormEvent) {
    e.preventDefault();
    const errs: Errors = {
      email: checkEmail(email) ?? undefined,
      password: checkPassword(password) ?? undefined,
      confirm: !confirm ? "Type your password again." : confirm !== password ? "The passwords don't match." : undefined,
      agree: agree ? undefined : "Please agree to the Terms and Privacy Policy to continue.",
    };
    setErrors(errs);
    setFormError(null);
    const first = (Object.keys(errs) as (keyof Errors)[]).find((k) => errs[k]);
    if (first) return document.getElementById(`su-${first}`)?.focus();

    setBusy("email");
    const { data, error } = await supabase().auth.signUp({
      email: email.trim(),
      password,
      options: { emailRedirectTo: siteUrl("/auth/confirm/"), data: { accepted_terms_at: new Date().toISOString() } },
    });
    setBusy(null);
    if (error) {
      const msg = authMessage(error);
      if (error.code === "weak_password") return setErrors({ password: msg });
      // A confirmation email went to this address moments ago (an earlier attempt, or an unconfirmed account).
      // Show the same "check your inbox" screen as always, so the form doesn't reveal whether the email is registered.
      if (error.code === "over_email_send_rate_limit" || error.code === "user_already_exists") return setSentTo(email.trim());
      return setFormError(msg);
    }
    // With email confirmation on, there is no session yet. (If the project ever turns confirmation off, go straight in.)
    if (data.session) return router.replace(next);
    setSentTo(email.trim());
  }

  async function google() {
    setBusy("google");
    const err = await signInWithGoogle(next);
    if (err) {
      setBusy(null);
      setFormError(err);
    }
  }

  return (
    <AuthShell
      title="Create your MIMO account"
      intro={<>Free, no card needed. Already have one? <TextLink href={`/signin/${params.get("next") ? `?next=${encodeURIComponent(next)}` : ""}`}>Sign in</TextLink></>}
      who="flick"
      mood="happy"
      aside="Powerful AI, a little personality. Free for everyone."
    >
      {paidPlan && (
        <Alert tone="info" className="mb-6">
          {paidPlan} isn&apos;t on sale yet. Create a free account today and you&apos;ll be first to know when it opens.
        </Alert>
      )}

      {googleEnabled && (
        <>
          <GoogleButton onClick={google} busy={busy === "google"} />
          <Divider>or sign up with email</Divider>
        </>
      )}

      <form onSubmit={submit} noValidate className="space-y-5">
        <Field id="su-email" label="Email" type="email" autoComplete="email" inputMode="email" maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
        <PasswordField id="su-password" label="Password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} showRules />
        <PasswordField id="su-confirm" label="Confirm password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={errors.confirm} />

        <div>
          <label className="group flex cursor-pointer items-start gap-3">
            <input
              id="su-agree"
              type="checkbox"
              checked={agree}
              onChange={(e) => setAgree(e.target.checked)}
              aria-invalid={errors.agree ? true : undefined}
              aria-describedby={errors.agree ? "su-agree-err" : undefined}
              className="peer sr-only"
            />
            <span
              aria-hidden
              className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-lg border-2 border-lav-3 bg-white transition-colors peer-checked:border-ink peer-checked:bg-lime peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-purple-strong group-hover:border-purple-strong"
            >
              {agree && <Check className="size-4" strokeWidth={3.5} />}
            </span>
            <span className="text-ink-2">
              I agree to the{" "}
              <Link href="/terms/" target="_blank" className="font-semibold text-purple-deep underline decoration-2 underline-offset-2">
                Terms of Service
              </Link>{" "}
              and have read the{" "}
              <Link href="/privacy/" target="_blank" className="font-semibold text-purple-deep underline decoration-2 underline-offset-2">
                Privacy Policy
              </Link>
              .
            </span>
          </label>
          {errors.agree && (
            <p id="su-agree-err" className="mt-2 text-[0.9375rem] font-medium text-[#b42318]">
              {errors.agree}
            </p>
          )}
        </div>

        <Alert>{formError}</Alert>
        <Submit busy={busy === "email"}>Create free account</Submit>
      </form>
    </AuthShell>
  );
}
