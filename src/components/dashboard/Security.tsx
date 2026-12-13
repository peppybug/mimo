"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, LogOut, MonitorSmartphone, Trash2, X } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useCooldown } from "@/components/auth/CheckEmail";
import { Alert, Field, PasswordField, Submit } from "@/components/auth/ui";
import { signInMethods } from "@/components/auth/pages/ResetPassword";
import { Creature } from "@/components/mascot/Creature";
import { Button } from "@/components/ui/Button";
import { authCode, authMessage, checkPassword } from "@/lib/auth/errors";
import { siteUrl } from "@/lib/auth/redirect";
import { deleteAllFiles } from "@/lib/chat";
import { googleEnabled, supabase } from "@/lib/supabase";
import { Block, DashHeader, Tag, fmtDateTime } from "./ui";

const METHOD: Record<string, string> = {
  password: "your password",
  oauth: "Google",
  otp: "a code we emailed you",
  magiclink: "a link we emailed you",
  recovery: "a password reset link",
  email_signup: "your sign-up confirmation",
};

export function Security() {
  const { user, session } = useAuth();
  const providers = (user?.identities ?? []).map((i) => i.provider);
  const hasPassword = providers.includes("email");
  const hasGoogle = providers.includes("google");
  const methods = signInMethods(session);
  const now = methods.at(-1);

  return (
    <div className="space-y-12">
      <DashHeader eyebrow="Security" title="Keep your account yours">
        How you sign in, your password, and where you&apos;re signed in.
      </DashHeader>

      <Block id="methods" title="Ways you sign in">
        <ul className="divide-y-2 divide-line rounded-[24px] border-2 border-line">
          <Method icon={<KeyRound className="size-5" aria-hidden />} name="Email and password" detail={user?.email ?? ""} on={hasPassword} offText="Not set up. Add a password below." />
          <Method
            icon={<GoogleMark />}
            name="Google"
            detail={hasGoogle ? (user?.identities?.find((i) => i.provider === "google")?.identity_data?.email as string | undefined) ?? "Connected" : ""}
            on={hasGoogle}
            offText={
              googleEnabled
                ? `Not connected. Choose "Continue with Google" when you sign in, using ${user?.email}, and it connects automatically.`
                : "Not available yet."
            }
          />
        </ul>
        <dl className="mt-5 grid gap-x-8 gap-y-3 text-[0.9375rem] sm:grid-cols-2">
          <div>
            <dt className="text-ink-3">This session started with</dt>
            <dd className="font-semibold">{now ? (METHOD[now] ?? now) : "—"}</dd>
          </div>
          <div>
            <dt className="text-ink-3">Last sign-in</dt>
            <dd className="font-semibold">{fmtDateTime(user?.last_sign_in_at)}</dd>
          </div>
        </dl>
      </Block>

      <Block id="password" title={hasPassword ? "Change password" : "Add a password"} intro={hasPassword ? "We'll email you when it changes." : undefined}>
        {hasPassword ? <ChangePassword /> : <SetPassword />}
      </Block>

      <Sessions />

      <DeleteBlock />
    </div>
  );
}

function Method({ icon, name, detail, on, offText }: { icon: ReactNode; name: string; detail: string; on: boolean; offText: string }) {
  return (
    <li className="flex items-start gap-4 p-4 sm:p-5">
      <span className={`grid size-11 shrink-0 place-items-center rounded-2xl ${on ? "bg-lav-2 text-purple-deep" : "bg-lav text-ink-3"}`}>{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2 font-semibold">
          {name}
          {on ? <Tag tone="lime">Connected</Tag> : <Tag tone="line">Off</Tag>}
        </p>
        <p className="mt-0.5 text-[0.9375rem] break-words text-ink-3">{on ? detail : offText}</p>
      </div>
    </li>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path fill="#4285F4" d="M22.6 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8Z" />
      <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1-3.7 1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23Z" />
      <path fill="#FBBC05" d="M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7.1H2.1a11 11 0 0 0 0 9.8l3.7-2.8Z" />
      <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7.1l3.7 2.8C6.7 7.3 9.1 5.4 12 5.4Z" />
    </svg>
  );
}

/* ---------------- sessions ---------------- */

function Sessions() {
  const { signOut } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState<"local" | "global" | null>(null);
  async function out(scope: "local" | "global") {
    setBusy(scope);
    await signOut(scope);
    router.replace("/signin/?notice=signed-out");
  }
  return (
    <Block id="sessions" title="Signing out" intro="You stay signed in on this device until you sign out. Signing out everywhere also ends sessions on your other phones, tablets and computers.">
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button variant="outline" onClick={() => out("local")} disabled={!!busy}>
          <LogOut className="size-4" aria-hidden /> {busy === "local" ? "Signing out…" : "Sign out"}
        </Button>
        <Button variant="ghost" onClick={() => out("global")} disabled={!!busy}>
          <MonitorSmartphone className="size-4" aria-hidden /> {busy === "global" ? "Signing out everywhere…" : "Sign out on all devices"}
        </Button>
      </div>
    </Block>
  );
}

/* ---------------- password ---------------- */

/**
 * Change password. Supabase checks the current password on the server (require_current_password), and may ask for
 * an emailed code first if the last sign-in wasn't recent (secure_password_change).
 *
 * Exception, enforced by Supabase itself: a session that started from an emailed link or code (sign-up confirmation,
 * recovery) has just proved control of the inbox, and the server does not check the current password for it. The
 * form says so instead of asking for a password it wouldn't verify.
 */
function ChangePassword() {
  const { user, session } = useAuth();
  const viaEmail = signInMethods(session).some((m) => m === "otp" || m === "magiclink" || m === "recovery");
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [nonce, setNonce] = useState("");
  const [needsCode, setNeedsCode] = useState(false);
  const [errors, setErrors] = useState<{ current?: string; password?: string; confirm?: string; nonce?: string }>({});
  const [msg, setMsg] = useState<{ tone: "error" | "success" | "info"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const errs = {
      current: current || viaEmail ? undefined : "Enter your current password.",
      password: checkPassword(password) ?? (password && !viaEmail && password === current ? "Choose a password you haven't used here." : undefined),
      confirm: !confirm ? "Type the new password again." : confirm !== password ? "The passwords don't match." : undefined,
      nonce: needsCode && !/^\d{6}$/.test(nonce.trim()) ? "Enter the 6-digit code from the email." : undefined,
    };
    setErrors(errs);
    setMsg(null);
    const first = (["current", "password", "confirm", "nonce"] as const).find((k) => errs[k]);
    if (first) return document.getElementById(`cp-${first}`)?.focus();

    setBusy(true);
    const sb = supabase();
    const { error } = await sb.auth.updateUser({
      password,
      ...(viaEmail ? {} : { current_password: current }),
      ...(needsCode ? { nonce: nonce.trim() } : {}),
    });
    if (error && authCode(error) === "reauthentication_needed") {
      const r = await sb.auth.reauthenticate();
      setBusy(false);
      if (r.error) return setMsg({ tone: "error", text: authMessage(r.error) });
      setNeedsCode(true);
      return setMsg({ tone: "info", text: `For your security, we emailed a 6-digit code to ${user?.email}. Enter it below, then save again.` });
    }
    setBusy(false);
    if (error) {
      const text = authMessage(error, "We couldn't change your password. Please try again.");
      if (/current password/i.test(error.message) || authCode(error) === "invalid_credentials") return setErrors({ current: "Your current password isn't right." });
      if (authCode(error) === "weak_password" || authCode(error) === "same_password") return setErrors({ password: text });
      if (authCode(error) === "reauthentication_not_valid") return setErrors({ nonce: text });
      return setMsg({ tone: "error", text });
    }
    setCurrent("");
    setPassword("");
    setConfirm("");
    setNonce("");
    setNeedsCode(false);
    setMsg({ tone: "success", text: "Password changed. We've emailed you a confirmation." });
  }

  return (
    <form onSubmit={submit} noValidate className="grid max-w-[30rem] gap-5">
      {viaEmail ? (
        <p className="rounded-2xl bg-lav p-4 text-[0.9375rem] text-ink-2">
          You signed in with a link or code we emailed you, which already proves it&apos;s you, so you don&apos;t need your current password
          here. Next time you sign in with your password, we&apos;ll ask for it.
        </p>
      ) : (
        <PasswordField id="cp-current" label="Current password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} error={errors.current} />
      )}
      <PasswordField id="cp-password" label="New password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} showRules />
      <PasswordField id="cp-confirm" label="Confirm new password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={errors.confirm} />
      {needsCode && (
        <Field id="cp-nonce" label="Security code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={nonce} onChange={(e) => setNonce(e.target.value.replace(/\D/g, ""))} error={errors.nonce} className="max-w-[16rem]" />
      )}
      <Alert tone={msg?.tone}>{msg?.text}</Alert>
      <Submit busy={busy} variant="ink" className="w-full sm:w-auto">
        Change password
      </Submit>
      <p className="text-[0.9375rem] text-ink-3">
        Forgot your current password? <Link href="/forgot-password/" className="font-semibold text-purple-deep underline decoration-2 underline-offset-4">Reset it by email</Link>.
      </p>
    </form>
  );
}

/** People who only use Google can add a password through the emailed reset flow. */
function SetPassword() {
  const { user } = useAuth();
  const [left, cool] = useCooldown();
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  async function send() {
    setBusy(true);
    const { error } = await supabase().auth.resetPasswordForEmail(user!.email!, { redirectTo: siteUrl("/auth/confirm/") });
    setBusy(false);
    if (error) return setMsg({ tone: "error", text: authMessage(error) });
    cool(60);
    setMsg({ tone: "success", text: `We emailed a link to ${user?.email}. Open it to choose a password.` });
  }
  return (
    <div className="max-w-[34rem]">
      <p className="text-ink-2">You sign in with Google. You can also add a password, so you can sign in with your email too.</p>
      <Button variant="ink" className="mt-5" onClick={send} disabled={busy || left > 0}>
        {left > 0 ? `Email sent · again in ${left}s` : "Email me a link to set a password"}
      </Button>
      <Alert tone={msg?.tone} className="mt-5">
        {msg?.text}
      </Alert>
    </div>
  );
}

/* ---------------- delete ---------------- */

function DeleteBlock() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const ok = typed.trim().toLowerCase() === "delete";

  function open() {
    setTyped("");
    setError(null);
    dialog.current?.showModal();
  }

  async function remove(e: FormEvent) {
    e.preventDefault();
    if (!ok) return setError("Type DELETE to confirm.");
    setBusy(true);
    setError(null);
    // Runs in the database as the signed-in user: it can only ever delete the caller's own account.
    // Files live in Storage, which a database cascade can't reach: remove them first (own folder only, by policy).
    try {
      await deleteAllFiles();
    } catch {
      setBusy(false);
      return setError("We couldn't delete your files. Please try again, or contact us and we'll do it for you.");
    }
    const { error } = await supabase().rpc("delete_my_account");
    if (error) {
      setBusy(false);
      return setError("We couldn't delete your account. Please try again, or contact us and we'll do it for you.");
    }
    await signOut("local").catch(() => {});
    dialog.current?.close();
    router.replace("/goodbye/");
  }

  return (
    <Block id="delete" title="Delete account" tone="danger" intro="Permanently delete your MIMO account and the data that belongs to it.">
      <Button variant="outline" onClick={open} className="border-[#fecdca]! text-[#b42318]! hover:border-[#fda29b]! hover:bg-[#fef3f2]!">
        <Trash2 className="size-4" aria-hidden /> Delete my account
      </Button>

      <dialog
        ref={dialog}
        aria-labelledby="del-title"
        onClick={(e) => e.target === dialog.current && !busy && dialog.current?.close()}
        className="m-auto w-[min(94vw,34rem)] rounded-[32px] bg-white p-0 text-ink shadow-[0_30px_80px_-20px_rgb(32_22_51/0.35)] open:animate-[dialog-in_360ms_var(--ease-spring)]"
      >
        <form onSubmit={remove} className="relative p-6 sm:p-8" noValidate>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            aria-label="Close"
            disabled={busy}
            className="absolute top-3 right-3 grid size-11 place-items-center rounded-full text-ink-3 transition-colors hover:bg-lav hover:text-ink"
          >
            <X className="size-5" aria-hidden />
          </button>
          <Creature id="pebble" mood="surprised" label="" className="h-16 w-auto" />
          <h2 id="del-title" className="mt-4 text-[1.5rem] leading-tight font-bold">
            Delete your account?
          </h2>
          <p className="mt-2 text-ink-2">This can&apos;t be undone. You&apos;ll be signed out straight away.</p>
          <div className="mt-5 grid gap-4 text-[0.9375rem] sm:grid-cols-2">
            <div className="rounded-2xl bg-[#fef3f2] p-4">
              <p className="font-bold text-[#912018]">Deleted now</p>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-ink-2">
                <li>Your login ({user?.email})</li>
                <li>Your profile: name, picture, plan and preferences</li>
                <li>All your active sessions</li>
              </ul>
            </div>
            <div className="rounded-2xl bg-lav p-4">
              <p className="font-bold">May be kept for a while</p>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-ink-2">
                <li>Encrypted backups, until they expire</li>
                <li>Security logs at our providers, for a limited time</li>
                <li>Emails you sent us, unless you ask us to delete them</li>
                <li>Records the law requires us to keep</li>
              </ul>
            </div>
          </div>
          <p className="mt-3 text-[0.875rem] text-ink-3">
            Details are in our <Link href="/privacy/" className="font-semibold underline">Privacy Policy</Link>.
          </p>
          <Field
            id="del-confirm"
            label='Type "DELETE" to confirm'
            autoComplete="off"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            error={error}
            className="mt-6"
          />
          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => dialog.current?.close()} disabled={busy}>
              Keep my account
            </Button>
            <Submit busy={busy} variant="ink" disabled={!ok} className="w-full bg-[#b42318]! text-white! hover:bg-[#912018]! sm:w-auto">
              Delete forever
            </Submit>
          </div>
        </form>
      </dialog>
    </Block>
  );
}
