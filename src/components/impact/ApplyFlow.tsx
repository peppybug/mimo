"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Check, Copy, LoaderCircle, Pencil } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Alert } from "@/components/auth/ui";
import { Creature } from "@/components/mascot/Creature";
import { Button, ButtonLink, buttonClass } from "@/components/ui/Button";
import {
  FORMS,
  OPEN_STATUSES,
  PROGRAMMES,
  checkField,
  explain,
  fmtDateTime,
  isShown,
  payload,
  programmeState,
  type Answers,
  type FieldDef,
  type Programme,
} from "@/lib/impact";
import { mailto, SITE } from "@/lib/site";
import { authConfigured, supabase } from "@/lib/supabase";

/*
 * The application form for one programme: a few short steps, a review step, then a confirmation.
 *
 * Answers are kept in this tab's sessionStorage (not sent anywhere) until submitted, so a refresh or a sign-in
 * doesn't lose them. Each submission carries a random key, created once and reused on retry, so a double click or a
 * lost response can never create two applications: the database returns the one it already made.
 */

type Draft = { answers: Answers; step: number; key: string | null };
type Done = { reference: string; created_at: string; duplicate: boolean };

const inputCls =
  "block w-full rounded-2xl border-2 border-line bg-white px-4 text-[1.0625rem] text-ink placeholder:text-ink-3/70 transition-colors " +
  "hover:border-lav-3 focus:border-purple-strong focus:outline-none aria-[invalid=true]:border-[#d92d20]";

export function ApplyFlow({ programme }: { programme: Programme }) {
  const { status, user } = useAuth();
  const [open, setOpen] = useState<boolean | null>(null);
  const [openApp, setOpenApp] = useState<{ reference: string } | null>(null);
  const [loadError, setLoadError] = useState(false);
  const p = PROGRAMMES[programme];

  useEffect(() => {
    if (!authConfigured) return;
    programmeState().then(
      (s) => setOpen(s[programme]),
      () => setLoadError(true),
    );
  }, [programme]);

  // For Good takes one open application per account: say so before anyone fills in the form again.
  useEffect(() => {
    if (programme !== "for_good" || status !== "signedIn" || !user) return;
    supabase()
      .from("impact_applications")
      .select("reference")
      .eq("user_id", user.id)
      .eq("programme", "for_good")
      .in("status", OPEN_STATUSES)
      .limit(1)
      .then(({ data }) => setOpenApp(data?.[0] ?? null));
  }, [programme, status, user]);

  if (!authConfigured)
    return <Notice who="pebble" title="Applications aren't available here">This copy of the site isn&apos;t connected to MIMO accounts.</Notice>;
  if (loadError)
    return (
      <Notice who="moon" title="We couldn't check whether applications are open">
        Please refresh the page in a moment.
      </Notice>
    );
  if (open === null || status === "loading") return <Spinner />;
  if (!open)
    return (
      <Notice who="moon" title={`${p.name} isn't taking applications yet`}>
        <p>
          The form will open on this page when the programme is ready. Until then we aren&apos;t accepting applications, and
          nothing you send by email counts as one.
        </p>
        <p className="mt-3">
          You can already read the <Link className="font-semibold text-purple-deep underline decoration-2 underline-offset-4" href="/impact/guidelines/">eligibility criteria and guidelines</Link>.
        </p>
      </Notice>
    );
  if (status !== "signedIn" || !user) {
    const next = encodeURIComponent(p.href);
    return (
      <Notice who="mimo" mood="hi" title="Sign in to apply">
        <p>
          Applications are linked to a free MIMO account, so you can follow yours, answer our questions and withdraw it
          whenever you like. The email address on your account is the one we&apos;ll use to contact you.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <ButtonLink href={`/signin/?next=${next}`} variant="ink">
            Sign in
          </ButtonLink>
          <ButtonLink href={`/signup/?next=${next}`} variant="outline">
            Create a free account
          </ButtonLink>
        </div>
      </Notice>
    );
  }
  if (openApp)
    return (
      <Notice who="bean" mood="happy" title="You already have an open application">
        <p>
          Your MIMO for Good application <strong className="font-mono">{openApp.reference}</strong> is still being
          considered. Each account can have one open application for this programme; you can add to it from your
          applications page.
        </p>
        <ButtonLink href="/account/applications/" variant="ink" className="mt-5">
          See my applications
        </ButtonLink>
      </Notice>
    );
  return <Form programme={programme} userId={user.id} email={user.email ?? ""} />;
}

/* ---------------------------------------------------------------------------------------------- the form */

function Form({ programme, userId, email }: { programme: Programme; userId: string; email: string }) {
  const steps = FORMS[programme];
  const storeKey = `mimo-impact-draft:${programme}:${userId}`;
  // Rendered only in the browser (after sign-in), so sessionStorage is there.
  const [draft, setDraft] = useState<Draft>(() => {
    try {
      const raw = sessionStorage.getItem(storeKey);
      if (raw) return JSON.parse(raw) as Draft;
    } catch {
      /* no draft */
    }
    return { answers: {}, step: 0, key: null };
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmed, setConfirmed] = useState(false);
  const [confirmError, setConfirmError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const total = steps.length + 1; // + review


  useEffect(() => {
    if (done) return;
    try {
      sessionStorage.setItem(storeKey, JSON.stringify(draft));
    } catch {
      /* storage full or blocked: the form still works, it just won't survive a refresh */
    }
  }, [draft, done, storeKey]);

  const go = useCallback((step: number) => {
    setDraft((d) => ({ ...d, step }));
    setProblem(null);
    requestAnimationFrame(() => top.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }, []);

  const set = (key: string, value: string | string[]) => {
    // Changing an answer after reaching the review step makes it a new submission.
    setDraft((d) => ({ ...d, answers: { ...d.answers, [key]: value }, key: null }));
    setErrors((e) => (e[key] ? { ...e, [key]: "" } : e));
  };

  const stepErrors = (i: number) => {
    const out: Record<string, string> = {};
    for (const f of steps[i].fields) {
      const e = checkField(f, draft.answers);
      if (e) out[f.key] = e;
    }
    return out;
  };

  const next = () => {
    const e = stepErrors(draft.step);
    if (Object.keys(e).length) {
      setErrors(e);
      requestAnimationFrame(() => document.getElementById(`f-${Object.keys(e)[0]}`)?.focus());
      return;
    }
    go(draft.step + 1);
  };

  const submit = async () => {
    if (!confirmed) {
      setConfirmError(true);
      return;
    }
    // Check every step again; send people to the first problem.
    for (let i = 0; i < steps.length; i++) {
      const e = stepErrors(i);
      if (Object.keys(e).length) {
        setErrors(e);
        go(i);
        return;
      }
    }
    setBusy(true);
    setProblem(null);
    const key = draft.key ?? crypto.randomUUID();
    if (!draft.key) setDraft((d) => ({ ...d, key }));
    try {
      sessionStorage.setItem(storeKey, JSON.stringify({ ...draft, key }));
    } catch {
      /* ignore */
    }
    const { data, error } = await supabase().rpc("impact_submit", {
      p_programme: programme,
      p_submission_key: key,
      p: payload(programme, draft.answers, confirmed),
    });
    setBusy(false);
    if (error || !data?.[0]) {
      const x = explain(error?.message);
      if (x.field) {
        const at = steps.findIndex((s) => s.fields.some((f) => f.key === x.field));
        if (at >= 0) {
          setErrors({ [x.field]: x.text });
          go(at);
          return;
        }
      }
      setProblem(x.text);
      return;
    }
    const row = data[0] as { reference: string; created_at: string; duplicate: boolean };
    try {
      sessionStorage.removeItem(storeKey);
    } catch {
      /* ignore */
    }
    setDone(row);
    requestAnimationFrame(() => top.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  if (done) return <Confirmation programme={programme} done={done} email={email} />;

  const onReview = draft.step >= steps.length;
  const step = onReview ? null : steps[draft.step];
  const names = [...steps.map((s) => s.title), "Review"];

  return (
    <div ref={top} className="scroll-mt-28">
      <Progress names={names} at={draft.step} total={total} />

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={draft.step}
          initial={{ opacity: 0, x: 18 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -18 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="mt-8 rounded-[32px] border-2 border-line bg-white p-5 sm:p-8"
        >
          {step ? (
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                next();
              }}
            >
              <h2 className="text-[1.5rem] leading-tight font-extrabold sm:text-[1.75rem]">{step.title}</h2>
              {step.intro && <p className="mt-2 text-ink-2">{step.intro}</p>}
              <div className="mt-7 space-y-7">
                {step.fields
                  .filter((f) => isShown(f, draft.answers))
                  .map((f) => (
                    <FieldInput key={f.key} f={f} value={draft.answers[f.key]} error={errors[f.key]} onChange={(v) => set(f.key, v)} />
                  ))}
                {step.fields.some((f) => f.key === "contact_name") && (
                  <div>
                    <p className="mb-2 font-display text-[0.875rem] font-semibold">Contact email</p>
                    <p className="rounded-2xl bg-lav px-4 py-3.5 font-semibold break-all">{email}</p>
                    <p className="mt-2 text-[0.9375rem] text-ink-3">
                      The email address on your MIMO account. To use another one, change it in your account first.
                    </p>
                  </div>
                )}
              </div>
              <Nav back={draft.step > 0 ? () => go(draft.step - 1) : undefined}>
                <button type="submit" className={buttonClass({ variant: "ink", size: "lg" })}>
                  {draft.step === steps.length - 1 ? "Review my answers" : "Continue"} <ArrowRight className="size-5" aria-hidden />
                </button>
              </Nav>
            </form>
          ) : (
            <div>
              <h2 className="text-[1.5rem] leading-tight font-extrabold sm:text-[1.75rem]">Check your answers</h2>
              <p className="mt-2 text-ink-2">Nothing has been sent yet. You can change anything before you submit.</p>
              <div className="mt-7 space-y-6">
                {steps.map((s, i) => (
                  <section key={s.id} className="rounded-[24px] bg-lav p-5" aria-labelledby={`rv-${s.id}`}>
                    <div className="flex items-center justify-between gap-3">
                      <h3 id={`rv-${s.id}`} className="font-display text-[1.0625rem] font-bold">
                        {s.title}
                      </h3>
                      <button
                        type="button"
                        onClick={() => go(i)}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 font-display text-[0.875rem] font-semibold text-purple-deep hover:bg-white"
                      >
                        <Pencil className="size-4" aria-hidden /> Change<span className="sr-only"> {s.title}</span>
                      </button>
                    </div>
                    <dl className="mt-3 space-y-3">
                      {s.fields
                        .filter((f) => isShown(f, draft.answers))
                        .map((f) => (
                          <div key={f.key}>
                            <dt className="text-[0.875rem] font-semibold text-ink-3">{f.label}</dt>
                            <dd className="mt-0.5 break-words whitespace-pre-wrap">{shown(f, draft.answers[f.key])}</dd>
                          </div>
                        ))}
                      {s.fields.some((f) => f.key === "contact_name") && (
                        <div>
                          <dt className="text-[0.875rem] font-semibold text-ink-3">Contact email</dt>
                          <dd className="mt-0.5 break-all">{email}</dd>
                        </div>
                      )}
                    </dl>
                  </section>
                ))}
              </div>

              <div className="mt-7 rounded-[24px] border-2 border-line p-5">
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={confirmed}
                    onChange={(e) => {
                      setConfirmed(e.target.checked);
                      setConfirmError(false);
                    }}
                    aria-invalid={confirmError || undefined}
                    aria-describedby="confirm-err"
                    className="mt-1 size-5 shrink-0 accent-[#8055e8]"
                  />
                  <span className="text-[0.9375rem]">
                    <strong className="font-semibold">I confirm that:</strong>
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-ink-2">
                      <li>I&apos;m 18 or older, and I&apos;m allowed to apply on behalf of anyone this application is for.</li>
                      <li>I understand applying doesn&apos;t guarantee funding, free access or any other support. Every application is reviewed individually, and many won&apos;t be selected.</li>
                      <li>
                        I&apos;ve read how MIMO uses and keeps application data, in the <Link href="/impact/guidelines/#data" className="font-semibold text-purple-deep underline underline-offset-2">guidelines</Link> and
                        the <Link href="/privacy/#impact" className="font-semibold text-purple-deep underline underline-offset-2">Privacy Policy</Link>.
                      </li>
                    </ul>
                  </span>
                </label>
                {confirmError && (
                  <p id="confirm-err" className="mt-3 text-[0.9375rem] font-medium text-[#b42318]">
                    Please tick this box to submit.
                  </p>
                )}
              </div>

              <Alert className="mt-6">{problem}</Alert>

              <Nav back={() => go(steps.length - 1)}>
                <button type="button" onClick={submit} disabled={busy} aria-busy={busy || undefined} className={buttonClass({ variant: "lime", size: "lg" })}>
                  {busy && <LoaderCircle className="size-5 animate-spin motion-reduce:animate-none" aria-hidden />}
                  {busy ? "Submitting…" : "Submit application"}
                </button>
              </Nav>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
      <p className="mt-4 text-center text-[0.875rem] text-ink-3">Your answers are saved in this browser tab until you submit.</p>
    </div>
  );
}

function shown(f: FieldDef, v: Answers[string]) {
  if (v === undefined || v === "" || (Array.isArray(v) && !v.length)) return <span className="text-ink-3">Not given</span>;
  const label = (x: string) => f.options?.find((o) => o.value === x)?.label ?? x;
  return Array.isArray(v) ? v.map(label).join(", ") : label(v);
}

/* ---------------------------------------------------------------------------------------------- pieces */

function Progress({ names, at, total }: { names: string[]; at: number; total: number }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-display text-[0.875rem] font-bold" aria-live="polite">
          Step {at + 1} of {total}: <span className="text-purple-deep">{names[at]}</span>
        </p>
      </div>
      <div
        role="progressbar"
        aria-label="Application progress"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={at + 1}
        aria-valuetext={`Step ${at + 1} of ${total}: ${names[at]}`}
        className="mt-3 flex gap-1.5"
      >
        {names.map((n, i) => (
          <span key={n} className={`h-2 flex-1 rounded-full transition-colors duration-300 ${i <= at ? "bg-purple-strong" : "bg-lav-2"}`} />
        ))}
      </div>
      <ol className="mt-3 hidden justify-between gap-2 sm:flex" aria-hidden>
        {names.map((n, i) => (
          <li key={n} className={`flex-1 text-[0.8125rem] font-semibold ${i === at ? "text-ink" : "text-ink-3"}`}>
            {i < at && <Check className="mr-1 inline size-3.5 text-purple-strong" />}
            {n}
          </li>
        ))}
      </ol>
    </div>
  );
}

function Nav({ back, children }: { back?: () => void; children: ReactNode }) {
  return (
    <div className="mt-9 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
      {back ? (
        <Button variant="ghost" size="lg" onClick={back}>
          <ArrowLeft className="size-5" aria-hidden /> Back
        </Button>
      ) : (
        <span />
      )}
      {children}
    </div>
  );
}

function FieldInput({ f, value, error, onChange }: { f: FieldDef; value: Answers[string]; error?: string; onChange: (v: string | string[]) => void }) {
  const id = `f-${f.key}`;
  const hintId = useId();
  const errId = `${id}-err`;
  const describedBy = [error ? errId : null, f.hint ? hintId : null].filter(Boolean).join(" ") || undefined;
  const str = typeof value === "string" ? value : "";
  const label = (
    <>
      {f.label}
      {f.optional && <span className="font-normal text-ink-3"> (optional)</span>}
    </>
  );
  const foot = (
    <>
      {error && (
        <p id={errId} className="mt-2 text-[0.9375rem] font-medium text-[#b42318]">
          {error}
        </p>
      )}
      {f.hint && (
        <p id={hintId} className="mt-2 text-[0.9375rem] text-ink-3">
          {f.hint}
        </p>
      )}
    </>
  );

  if (f.kind === "choice" || f.kind === "multi") {
    const list = Array.isArray(value) ? value : [];
    return (
      <fieldset aria-describedby={describedBy}>
        <legend className="mb-2 font-display text-[0.875rem] font-semibold">{label}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {f.options!.map((o, i) => {
            const checked = f.kind === "multi" ? list.includes(o.value) : str === o.value;
            return (
              <label
                key={o.value}
                className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 py-3 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-purple-strong ${
                  checked ? "border-purple-strong bg-lav" : "border-line hover:border-lav-3"
                }`}
              >
                <input
                  id={i === 0 ? id : undefined}
                  type={f.kind === "multi" ? "checkbox" : "radio"}
                  name={f.key}
                  value={o.value}
                  checked={checked}
                  aria-invalid={error ? true : undefined}
                  onChange={() => onChange(f.kind === "multi" ? (checked ? list.filter((x) => x !== o.value) : [...list, o.value]) : o.value)}
                  className="size-5 shrink-0 accent-[#8055e8]"
                />
                <span>
                  <span className="block font-semibold">{o.label}</span>
                  {o.hint && <span className="block text-[0.875rem] text-ink-3">{o.hint}</span>}
                </span>
              </label>
            );
          })}
        </div>
        {foot}
      </fieldset>
    );
  }

  const common = {
    id,
    value: str,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
    maxLength: f.max,
    placeholder: f.placeholder,
    autoComplete: f.autoComplete ?? "off",
  };
  const long = f.kind === "textarea" || f.kind === "links";
  return (
    <div>
      <label htmlFor={id} className="mb-2 block font-display text-[0.875rem] font-semibold">
        {label}
      </label>
      {long ? (
        <textarea {...common} rows={f.kind === "links" ? 3 : 5} onChange={(e) => onChange(e.target.value)} className={`${inputCls} min-h-28 py-3 leading-relaxed`} />
      ) : (
        <input {...common} type={f.kind === "url" ? "url" : "text"} inputMode={f.kind === "url" ? "url" : undefined} onChange={(e) => onChange(e.target.value)} className={`${inputCls} h-14`} />
      )}
      {f.kind === "textarea" && (
        <p className="mt-1.5 text-right text-[0.8125rem] text-ink-3" aria-hidden>
          {str.length} / {f.max}
        </p>
      )}
      {foot}
    </div>
  );
}

function Confirmation({ programme, done, email }: { programme: Programme; done: Done; email: string }) {
  const p = PROGRAMMES[programme];
  const [copied, setCopied] = useState(false);
  const contact = useMemo(() => mailto(`MIMO Impact application ${done.reference}`, `Application reference: ${done.reference}\n\n`), [done.reference]);
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="rounded-[32px] bg-lav p-6 sm:p-10" role="status" aria-live="polite">
      <Creature id="mimo" mood="happy" label="" className="h-20 w-auto" />
      <h2 className="mt-5 text-[clamp(1.75rem,4vw,2.5rem)] leading-tight font-extrabold">Application received</h2>
      <p className="mt-2 text-lg text-ink-2">
        {done.duplicate ? "This application had already reached us, so we didn't create a second one." : `Thank you for applying to ${p.name}.`}
      </p>

      <dl className="mt-7 grid gap-4 rounded-[24px] bg-white p-5 sm:grid-cols-3">
        <div>
          <dt className="text-[0.875rem] font-semibold text-ink-3">Reference</dt>
          <dd className="mt-1 flex items-center gap-2 font-mono text-[1.25rem] font-bold">
            {done.reference}
            <button
              type="button"
              onClick={() => navigator.clipboard?.writeText(done.reference).then(() => setCopied(true))}
              className="grid size-10 place-items-center rounded-xl text-ink-3 hover:bg-lav hover:text-ink"
              aria-label="Copy reference"
            >
              {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
            </button>
          </dd>
        </div>
        <div>
          <dt className="text-[0.875rem] font-semibold text-ink-3">Programme</dt>
          <dd className="mt-1 font-semibold">{p.name}</dd>
        </div>
        <div>
          <dt className="text-[0.875rem] font-semibold text-ink-3">Submitted</dt>
          <dd className="mt-1 font-semibold">{fmtDateTime(done.created_at)}</dd>
        </div>
      </dl>

      <p className="mt-5 rounded-2xl border-2 border-lav-3 bg-white/60 px-4 py-3 text-[0.9375rem]">
        <strong className="font-semibold">We haven&apos;t sent a confirmation email.</strong> MIMO doesn&apos;t send
        application emails yet, so please note your reference. Your application and its status are always on your
        applications page.
      </p>

      <h3 className="mt-8 font-display text-[1.125rem] font-bold">What happens next</h3>
      <ol className="mt-3 space-y-3">
        {[
          "A person from MIMO reads every application individually. Nothing is decided automatically.",
          "If we need more information, we'll ask on your applications page, and we may also write to you at " + email + ".",
          "When there's a decision, it will appear on your applications page. Applying doesn't guarantee support, and many applications won't be selected.",
        ].map((t, i) => (
          <li key={i} className="flex gap-3">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-ink font-display text-[0.8125rem] font-bold text-white">{i + 1}</span>
            <span className="pt-0.5 break-words">{t}</span>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-[0.9375rem] text-ink-2">We don&apos;t promise a response time yet: the programmes are new and the team is small.</p>

      <div className="mt-8 flex flex-wrap gap-3">
        <ButtonLink href="/account/applications/" variant="ink">
          See my applications
        </ButtonLink>
        <a href={contact} className={buttonClass({ variant: "outline" })}>
          Email us about this application
        </a>
      </div>
      <p className="mt-3 text-[0.875rem] text-ink-3">Emails go to {SITE.email}. Please include your reference.</p>
    </motion.div>
  );
}

function Notice({ who, mood = "thinking", title, children }: { who: "mimo" | "moon" | "pebble" | "bean"; mood?: "hi" | "happy" | "thinking"; title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-5 rounded-[32px] bg-lav p-6 sm:flex-row sm:p-8">
      <Creature id={who} mood={mood} label="" className="h-16 w-auto shrink-0 self-start" />
      <div className="min-w-0">
        <h2 className="text-[1.375rem] leading-tight font-extrabold">{title}</h2>
        <div className="mt-2 text-ink-2">{children}</div>
      </div>
    </div>
  );
}

function Spinner() {
  return (
    <div className="grid min-h-48 place-items-center" role="status" aria-live="polite">
      <LoaderCircle className="size-7 animate-spin text-purple-strong motion-reduce:animate-none" aria-hidden />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
