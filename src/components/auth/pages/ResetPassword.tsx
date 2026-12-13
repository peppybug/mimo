"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { Alert, AuthShell, Loading, NotConfigured, PasswordField, Submit, TextLink } from "@/components/auth/ui";
import { authMessage, checkPassword } from "@/lib/auth/errors";
import { supabase } from "@/lib/supabase";
import type { Session } from "@supabase/supabase-js";

/** How this session was created, from the access token's amr claim (e.g. "password", "otp", "recovery", "oauth"). */
export function signInMethods(session: Session | null): string[] {
  try {
    const payload = JSON.parse(atob(session!.access_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return (payload.amr ?? []).map((a: { method: string }) => a.method);
  } catch {
    return [];
  }
}

/**
 * Step 2 of password recovery. /auth/confirm/ verified the emailed link and signed the person in with a
 * short-lived recovery session; here they choose the new password.
 */
export function ResetPassword() {
  const { status, session, signOut } = useAuth();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const recovery = signInMethods(session).some((m) => m === "recovery" || m === "otp");

  useEffect(() => {
    // A normal session (not from a reset link) changes its password from the account page, which asks for the current one.
    if (status === "signedIn" && !recovery && !done) router.replace("/account/#security");
  }, [status, recovery, done, router]);

  if (status === "unconfigured") return <NotConfigured />;
  if (status === "loading" || (status === "signedIn" && !recovery && !done)) return <Loading />;

  if (status === "signedOut" && !done)
    return (
      <AuthShell title="This link has expired" intro="Password reset links work once and expire after an hour." who="pebble" mood="surprised">
        <TextLink href="/forgot-password/">Send me a new link</TextLink>
      </AuthShell>
    );

  async function submit(e: FormEvent) {
    e.preventDefault();
    const errs = {
      password: checkPassword(password) ?? undefined,
      confirm: !confirm ? "Type the new password again." : confirm !== password ? "The passwords don't match." : undefined,
    };
    setErrors(errs);
    setFormError(null);
    if (errs.password) return document.getElementById("rp-password")?.focus();
    if (errs.confirm) return document.getElementById("rp-confirm")?.focus();
    setBusy(true);
    const { error } = await supabase().auth.updateUser({ password });
    if (error) {
      setBusy(false);
      const msg = authMessage(error);
      if (error.code === "weak_password" || error.code === "same_password") return setErrors({ password: msg });
      return setFormError(msg);
    }
    // End every session that existed before the reset (including any an intruder may have), then ask for a fresh sign-in.
    setDone(true);
    await signOut("global");
    router.replace("/signin/?notice=password-updated");
  }

  return (
    <AuthShell title="Choose a new password" intro="Make it one you haven't used for MIMO before." who="boot" mood="hi" aside="Fresh start. Locked in.">
      <form onSubmit={submit} noValidate className="space-y-5">
        <PasswordField id="rp-password" label="New password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} showRules />
        <PasswordField id="rp-confirm" label="Confirm new password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={errors.confirm} />
        <Alert>{formError}</Alert>
        <Submit busy={busy}>Save new password</Submit>
      </form>
    </AuthShell>
  );
}
