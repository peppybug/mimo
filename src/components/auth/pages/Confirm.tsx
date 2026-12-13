"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { EmailOtpType } from "@supabase/supabase-js";
import { signInMethods } from "@/components/auth/pages/ResetPassword";
import { AuthShell, Loading, NotConfigured, TextLink } from "@/components/auth/ui";
import { buttonClass } from "@/components/ui/Button";
import { authCode } from "@/lib/auth/errors";
import { authConfigured, supabase } from "@/lib/supabase";

const TYPES: EmailOtpType[] = ["email", "signup", "recovery", "email_change", "invite", "magiclink"];

type Result =
  | { kind: "working" }
  | { kind: "verified" }
  | { kind: "email-changed" }
  | { kind: "confirmed-elsewhere" }
  | { kind: "expired"; recovery: boolean }
  | { kind: "invalid" };

/** Read the link's parameters once, then remove them from the address bar so tokens don't linger in history. */
function readParams() {
  const q = new URLSearchParams(window.location.search);
  const h = new URLSearchParams(window.location.hash.slice(1));
  const get = (k: string) => q.get(k) ?? h.get(k);
  const out = { tokenHash: get("token_hash"), type: get("type"), code: get("code"), error: get("error"), errorCode: get("error_code") };
  window.history.replaceState(null, "", window.location.pathname);
  return out;
}

/**
 * Where email links land: sign-up confirmation, password recovery and email change.
 * The emails carry a one-time token_hash (works on any device). A ?code= from the default PKCE templates is
 * handled too. Expired, used or tampered links get a clear explanation and a way to get a new one.
 */
export function Confirm() {
  const router = useRouter();
  const ran = useRef(false);
  const [result, setResult] = useState<Result>({ kind: "working" });

  useEffect(() => {
    if (!authConfigured || ran.current) return;
    ran.current = true;
    const p = readParams();
    const sb = supabase();
    const recovery = p.type === "recovery";

    (async () => {
      if (p.error || p.errorCode) {
        return setResult(p.errorCode === "otp_expired" || p.error === "access_denied" ? { kind: "expired", recovery } : { kind: "invalid" });
      }
      if (p.tokenHash && p.type && TYPES.includes(p.type as EmailOtpType)) {
        const { error } = await sb.auth.verifyOtp({ token_hash: p.tokenHash, type: p.type as EmailOtpType });
        if (error) {
          const c = authCode(error);
          return setResult(c === "otp_expired" || c === "flow_state_expired" ? { kind: "expired", recovery } : { kind: "invalid" });
        }
        if (recovery) return router.replace("/reset-password/");
        return setResult(p.type === "email_change" ? { kind: "email-changed" } : { kind: "verified" });
      }
      if (p.code) {
        const { data, error } = await sb.auth.exchangeCodeForSession(p.code);
        // Supabase's default emails don't say which kind of link this was; the session's sign-in method does.
        if (!error) return recovery || signInMethods(data.session).includes("recovery") ? router.replace("/reset-password/") : setResult({ kind: "verified" });
        // The email was already confirmed by Supabase before redirecting here; only the browser hand-off failed
        // (e.g. the link was opened in another browser). Ask them to sign in.
        const c = authCode(error);
        if (c === "bad_code_verifier" || c === "flow_state_not_found") return setResult({ kind: "confirmed-elsewhere" });
        return setResult({ kind: "expired", recovery });
      }
      setResult({ kind: "invalid" });
    })();
  }, [router]);

  // Verified people head into MIMO after a short pause (or straight away with the button)
  useEffect(() => {
    if (result.kind !== "verified") return;
    const id = setTimeout(() => router.replace("/account/?welcome=1"), 2500);
    return () => clearTimeout(id);
  }, [result.kind, router]);

  if (!authConfigured) return <NotConfigured />;
  if (result.kind === "working") return <Loading label="Checking your link…" />;

  if (result.kind === "verified")
    return (
      <AuthShell title="You're in! 🎉" intro="Your email is confirmed and your MIMO account is ready." who="mimo" mood="happy" aside="Welcome to the crew.">
        <Link href="/account/?welcome=1" className={buttonClass({ variant: "lime", size: "lg", className: "w-full" })}>
          Go to my account
        </Link>
        <p className="mt-4 text-ink-3" role="status">
          Taking you there in a moment…
        </p>
      </AuthShell>
    );

  if (result.kind === "email-changed")
    return (
      <AuthShell title="Email updated" intro="Your MIMO account now uses your new email address." who="boot" mood="happy">
        <Link href="/account/" className={buttonClass({ variant: "lime", size: "lg", className: "w-full" })}>
          Back to my account
        </Link>
      </AuthShell>
    );

  if (result.kind === "confirmed-elsewhere")
    return (
      <AuthShell title="Email confirmed" intro="Your email is confirmed. Sign in to continue." who="mimo" mood="happy">
        <Link href="/signin/?notice=verified" className={buttonClass({ variant: "lime", size: "lg", className: "w-full" })}>
          Sign in
        </Link>
      </AuthShell>
    );

  if (result.kind === "expired")
    return (
      <AuthShell
        title="That link has expired"
        intro={result.recovery ? "Password reset links work once and expire after an hour." : "Confirmation links work once and expire after an hour."}
        who="pebble"
        mood="surprised"
      >
        <Link href={result.recovery ? "/forgot-password/" : "/verify-email/?reason=expired"} className={buttonClass({ variant: "lime", size: "lg", className: "w-full" })}>
          {result.recovery ? "Send me a new reset link" : "Send me a new link"}
        </Link>
        <p className="mt-6 text-ink-2">
          Already confirmed? <TextLink href="/signin/">Sign in</TextLink>
        </p>
      </AuthShell>
    );

  return (
    <AuthShell title="That link didn't work" intro="It may be incomplete, or it was already used. Try the newest email from us, or request a fresh link." who="pebble" mood="surprised">
      <div className="flex flex-col gap-3">
        <Link href="/verify-email/" className={buttonClass({ variant: "lime", size: "lg", className: "w-full" })}>
          Get a new confirmation link
        </Link>
        <Link href="/forgot-password/" className={buttonClass({ variant: "outline", size: "lg", className: "w-full" })}>
          Reset my password
        </Link>
      </div>
    </AuthShell>
  );
}
