"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, KeyRound, LogOut, MonitorSmartphone, Sparkles, Trash2, X } from "lucide-react";
import { nameFor, useAuth } from "@/components/auth/AuthProvider";
import { useCooldown } from "@/components/auth/CheckEmail";
import { Alert, Field, Loading, NotConfigured, PasswordField, Submit } from "@/components/auth/ui";
import { signInMethods } from "@/components/auth/pages/ResetPassword";
import { Creature } from "@/components/mascot/Creature";
import { CREATURES, type CreatureId } from "@/components/mascot/creatures";
import { Reveal } from "@/components/motion/Reveal";
import { Button, ButtonLink } from "@/components/ui/Button";
import { authCode, authMessage, checkDisplayName, checkPassword } from "@/lib/auth/errors";
import { siteUrl } from "@/lib/auth/redirect";
import { supabase, type Plan } from "@/lib/supabase";

const AVATARS = Object.keys(CREATURES) as CreatureId[];
const PLAN_LABEL: Record<Plan, string> = { free: "MIMO Free", plus: "MIMO Plus", pro: "MIMO Pro" };
const fmtDate = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "—");

export function Account() {
  const { status, user, profile, deliberate, signOut } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const welcome = params.get("welcome") === "1";

  // Protected page: signed-out visitors go to sign in and come back here afterwards.
  useEffect(() => {
    // Deliberate sign-outs and deletions navigate on their own
    if (status === "signedOut" && !deliberate) router.replace("/signin/?next=/account/&notice=session-expired");
  }, [status, deliberate, router]);

  // Re-check the session with the server (not just local storage). A deleted or banned account is signed out.
  useEffect(() => {
    if (status !== "signedIn") return;
    supabase()
      .auth.getUser()
      .then(({ error }) => {
        if (error && (error.status === 401 || error.status === 403 || authCode(error) === "user_not_found")) signOut("local");
      });
  }, [status, signOut]);

  if (status === "unconfigured") return <NotConfigured />;
  if (status !== "signedIn" || !user) return <Loading label="Opening your account…" />;

  const avatar = (profile?.avatar as CreatureId | null) ?? "mimo";
  const name = nameFor(user, profile);
  const plan = profile?.plan ?? "free";

  return (
    <section className="px-[max(5vw,16px)] pt-28 pb-24 sm:pt-36">
      <div className="mx-auto max-w-[980px]">
        {/* Header */}
        <Reveal className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="grid size-24 shrink-0 place-items-center rounded-[28px] bg-lav sm:size-28">
            <Creature id={avatar} mood="happy" track label="" className="h-[70%] w-auto" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-[0.8125rem] font-bold tracking-wide text-purple-deep uppercase">Your account</p>
            <h1 className="mt-1 truncate text-[clamp(2rem,5vw,3rem)] leading-[1.05] font-extrabold" data-testid="account-name">
              Hi, {name}
            </h1>
            <p className="mt-1 break-all text-ink-2">{user.email}</p>
          </div>
        </Reveal>

        {welcome && (
          <Alert tone="success" className="mt-8">
            Welcome to MIMO! Your free account is ready. Make it yours: pick a name and a crew member below.
          </Alert>
        )}

        {/* The app */}
        <Reveal className="mt-10 flex flex-col gap-5 rounded-[32px] bg-ink p-6 text-white sm:flex-row sm:items-center sm:p-8">
          <Creature id="flick" mood="hi" label="" className="h-20 w-auto shrink-0 self-start sm:self-center" />
          <div className="flex-1">
            <p className="font-display text-[0.75rem] font-bold tracking-wide text-lime uppercase">{PLAN_LABEL[plan]} is ready</p>
            <p className="mt-1 text-xl font-semibold">The MIMO chat opens at launch, right here in your account.</p>
            <p className="mt-1 text-white/75">You&apos;re all set. Your account, name and crew member will be waiting for you.</p>
          </div>
          <ButtonLink href="/labs/" variant="lime" className="self-start sm:self-center">
            Peek at MIMO Labs
          </ButtonLink>
        </Reveal>

        <div className="mt-10 grid gap-6">
          <ProfileCard avatar={avatar} />
          <PlanCard plan={plan} memberSince={profile?.created_at ?? user.created_at} />
          <SecurityCard />
          <SessionsCard />
          <DeleteCard />
        </div>
      </div>
    </section>
  );
}

/* ---------------- building blocks ---------------- */

function Card({ id, title, intro, children, tone = "default" }: { id?: string; title: string; intro?: ReactNode; children: ReactNode; tone?: "default" | "danger" }) {
  return (
    <Reveal as="section" y={20}>
      <div id={id} className={`scroll-mt-28 rounded-[32px] border-2 p-6 sm:p-8 ${tone === "danger" ? "border-[#fecdca]" : "border-line"}`}>
        <h2 className="text-[1.35rem] leading-tight font-bold">{title}</h2>
        {intro && <div className="mt-1.5 text-ink-2">{intro}</div>}
        <div className="mt-6">{children}</div>
      </div>
    </Reveal>
  );
}

/* ---------------- profile ---------------- */

function ProfileCard({ avatar }: { avatar: CreatureId }) {
  const { user, profile, refreshProfile } = useAuth();
  const [name, setName] = useState(profile?.display_name ?? "");
  const [pick, setPick] = useState<CreatureId>(avatar);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const loaded = useRef(false);

  // Fill the form once the profile arrives
  useEffect(() => {
    if (profile && !loaded.current) {
      loaded.current = true;
      setName(profile.display_name ?? "");
      setPick((profile.avatar as CreatureId | null) ?? "mimo");
    }
  }, [profile]);

  async function save(e: FormEvent) {
    e.preventDefault();
    const err = checkDisplayName(name);
    setError(err);
    setMsg(null);
    if (err) return document.getElementById("pf-name")?.focus();
    setBusy(true);
    // RLS limits this to the signed-in user's own row; column grants limit it to these fields.
    const { error } = await supabase().from("profiles").update({ display_name: name.trim(), avatar: pick }).eq("id", user!.id);
    setBusy(false);
    if (error) return setMsg({ tone: "error", text: "We couldn't save your profile. Please try again." });
    await refreshProfile();
    setMsg({ tone: "success", text: "Saved." });
  }

  return (
    <Card title="Profile" intro="How MIMO greets you, and who represents you.">
      <form onSubmit={save} noValidate className="space-y-6">
        <Field id="pf-name" label="Display name" autoComplete="nickname" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} error={error} className="max-w-[26rem]" />
        <fieldset>
          <legend className="mb-3 font-display text-[0.875rem] font-semibold">Profile picture</legend>
          <div className="grid grid-cols-4 gap-2.5 min-[420px]:grid-cols-5 sm:grid-cols-7" role="radiogroup">
            {AVATARS.map((id) => (
              <label key={id} className="group relative cursor-pointer">
                <input type="radio" name="avatar" value={id} checked={pick === id} onChange={() => setPick(id)} className="peer sr-only" />
                <span className="flex aspect-square items-center justify-center rounded-2xl border-2 border-transparent bg-lav transition-[background-color,border-color,translate] duration-200 group-hover:-translate-y-0.5 peer-checked:border-ink peer-checked:bg-lav-2 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-purple-strong">
                  <Creature id={id} mood={pick === id ? "happy" : "hi"} label="" className="h-[62%] w-auto" />
                </span>
                {pick === id && (
                  <span className="absolute -top-1.5 -right-1.5 grid size-6 place-items-center rounded-full bg-lime ring-2 ring-white">
                    <Check className="size-3.5" strokeWidth={3.5} aria-hidden />
                  </span>
                )}
                <span className="mt-1 block text-center text-[0.8125rem] font-semibold text-ink-2">{CREATURES[id].name}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <dl className="grid gap-4 rounded-2xl bg-lav p-4 text-[0.9375rem] sm:grid-cols-3">
          <div>
            <dt className="text-ink-3">Email</dt>
            <dd className="break-all font-semibold">{user?.email}</dd>
          </div>
          <div>
            <dt className="text-ink-3">Member since</dt>
            <dd className="font-semibold">{fmtDate(user?.created_at)}</dd>
          </div>
          <div>
            <dt className="text-ink-3">Email confirmed</dt>
            <dd className="font-semibold">{user?.email_confirmed_at ? fmtDate(user.email_confirmed_at) : "Not yet"}</dd>
          </div>
        </dl>
        <Alert tone={msg?.tone}>{msg?.text}</Alert>
        <Submit busy={busy} variant="ink" className="w-full sm:w-auto">
          Save profile
        </Submit>
      </form>
    </Card>
  );
}

/* ---------------- plan ---------------- */

function PlanCard({ plan, memberSince }: { plan: Plan; memberSince: string }) {
  return (
    <Card title="Your plan" intro="What's included, and what's coming.">
      <div className="flex flex-col gap-5 rounded-[24px] bg-lav p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="flex-1">
          <p className="flex items-center gap-2 font-display text-[1.25rem] font-bold" data-testid="plan-name">
            {PLAN_LABEL[plan]}
            <span className="rounded-full bg-lime px-2.5 py-0.5 text-[0.75rem] font-bold">Current plan</span>
          </p>
          <p className="mt-1 text-ink-2">
            {plan === "free"
              ? "A complete AI experience, not a trial. Memory, research, voice, images, the personalities and MIMO Labs are all included."
              : "Thanks for supporting MIMO."}
          </p>
          <p className="mt-2 text-[0.875rem] text-ink-3">On MIMO since {fmtDate(memberSince)}.</p>
        </div>
        <ButtonLink href="/pricing/" variant="outline" className="self-start sm:self-center">
          Compare plans
        </ButtonLink>
      </div>
      <p className="mt-4 flex items-start gap-2 text-[0.9375rem] text-ink-3">
        <Sparkles className="mt-0.5 size-4 shrink-0" aria-hidden />
        MIMO Plus and MIMO Pro aren&apos;t on sale yet, so there&apos;s nothing to pay. Billing and plan changes will appear here when they open.
      </p>
    </Card>
  );
}

/* ---------------- security ---------------- */

function SecurityCard() {
  const { user } = useAuth();
  const providers = (user?.identities ?? []).map((i) => i.provider);
  const hasPassword = providers.includes("email");
  return (
    <Card id="security" title="Password & security" intro="Keep your account yours.">
      <ul className="mb-6 flex flex-wrap gap-2" aria-label="Ways you sign in">
        {hasPassword && <Chip icon={<KeyRound className="size-4" aria-hidden />}>Email and password</Chip>}
        {providers.includes("google") && <Chip>Google</Chip>}
      </ul>
      {hasPassword ? <ChangePassword /> : <SetPassword />}
    </Card>
  );
}

function Chip({ children, icon }: { children: ReactNode; icon?: ReactNode }) {
  return <li className="inline-flex items-center gap-1.5 rounded-full bg-lav-2 px-3 py-1.5 text-[0.875rem] font-semibold">{icon}{children}</li>;
}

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

/* ---------------- sessions ---------------- */

function SessionsCard() {
  const { signOut } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState<"local" | "global" | null>(null);
  async function out(scope: "local" | "global") {
    setBusy(scope);
    await signOut(scope);
    router.replace("/signin/?notice=signed-out");
  }
  return (
    <Card title="Signing out" intro="You stay signed in on this device until you sign out.">
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button variant="outline" onClick={() => out("local")} disabled={!!busy}>
          <LogOut className="size-4" aria-hidden /> {busy === "local" ? "Signing out…" : "Sign out"}
        </Button>
        <Button variant="ghost" onClick={() => out("global")} disabled={!!busy}>
          <MonitorSmartphone className="size-4" aria-hidden /> {busy === "global" ? "Signing out everywhere…" : "Sign out on all devices"}
        </Button>
      </div>
    </Card>
  );
}

/* ---------------- delete ---------------- */

function DeleteCard() {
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
    <Card title="Delete account" tone="danger" intro="Permanently delete your MIMO account and the data that belongs to it.">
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
    </Card>
  );
}
