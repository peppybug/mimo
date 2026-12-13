"use client";

import { useId, useState, type ComponentProps, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { AlertCircle, Check, CheckCircle2, Eye, EyeOff, Info, LoaderCircle } from "lucide-react";
import { Creature, type Mood } from "@/components/mascot/Creature";
import type { CreatureId } from "@/components/mascot/creatures";
import { Blob } from "@/components/site/Shapes";
import { buttonClass } from "@/components/ui/Button";
import { passwordRules } from "@/lib/auth/errors";

/* ---------------- page shell ---------------- */

/**
 * Two columns on desktop: the form on white, a crew member on a lavender panel. On phones the panel
 * shrinks to a small creature above the heading, so the form is the first thing you see.
 */
export function AuthShell({
  title,
  intro,
  who = "mimo",
  mood = "hi",
  aside,
  children,
  wide = false,
}: {
  title: ReactNode;
  intro?: ReactNode;
  who?: CreatureId;
  mood?: Mood;
  aside?: ReactNode;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <section className="px-[max(5vw,16px)] pt-24 pb-20 sm:pt-32 sm:pb-28">
      <div className={`mx-auto grid max-w-[1120px] items-start gap-10 ${wide ? "" : "lg:grid-cols-[minmax(0,30rem)_1fr] lg:gap-16"}`}>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
          <Creature id={who} mood={mood} label="" className="mb-5 h-16 w-auto lg:hidden" />
          <h1 className="text-[clamp(2rem,5vw,2.75rem)] leading-[1.05] font-extrabold text-ink">{title}</h1>
          {intro && <div className="mt-3 text-lg text-ink-2">{intro}</div>}
          <div className="mt-8">{children}</div>
        </motion.div>
        {!wide && (
          <motion.aside
            aria-hidden
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.08 }}
            className="relative hidden min-h-[34rem] overflow-hidden rounded-[40px] bg-lav lg:block"
          >
            <Blob variant={2} className="absolute -top-16 -right-20 w-[75%] text-lav-2" />
            <div className="absolute inset-x-0 bottom-0 flex flex-col items-center px-10 pb-12">
              <div className="animate-bob w-[52%] max-w-[15rem]">
                <Creature id={who} mood={mood} track label="" className="h-auto w-full" />
              </div>
              {aside && <div className="mt-8 max-w-[22rem] text-center font-display text-[1.15rem] leading-snug font-bold text-ink">{aside}</div>}
            </div>
          </motion.aside>
        )}
      </div>
    </section>
  );
}

/* ---------------- fields ---------------- */

const inputCls =
  "block h-14 w-full rounded-2xl border-2 border-line bg-white px-4 text-[1.0625rem] text-ink placeholder:text-ink-3/70 transition-colors " +
  "hover:border-lav-3 focus:border-purple-strong focus:outline-none aria-[invalid=true]:border-[#d92d20]";

type FieldProps = { label: string; error?: string | null; hint?: ReactNode; trailing?: ReactNode } & ComponentProps<"input">;

export function Field({ label, error, hint, trailing, id, className = "", ...rest }: FieldProps) {
  const auto = useId();
  const fid = id ?? auto;
  const hintId = hint ? `${fid}-hint` : undefined;
  const errId = error ? `${fid}-err` : undefined;
  return (
    <div className={className}>
      <label htmlFor={fid} className="mb-2 block font-display text-[0.875rem] font-semibold text-ink">
        {label}
      </label>
      <div className="relative">
        <input
          id={fid}
          aria-invalid={error ? true : undefined}
          aria-describedby={[errId, hintId].filter(Boolean).join(" ") || undefined}
          className={`${inputCls} ${trailing ? "pr-14" : ""}`}
          {...rest}
        />
        {trailing && <div className="absolute inset-y-0 right-1.5 flex items-center">{trailing}</div>}
      </div>
      {error && (
        <p id={errId} className="mt-2 flex items-start gap-1.5 text-[0.9375rem] font-medium text-[#b42318]">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden /> {error}
        </p>
      )}
      {hint && <div id={hintId} className="mt-2 text-[0.9375rem] text-ink-3">{hint}</div>}
    </div>
  );
}

export function PasswordField({ showRules = false, value, ...rest }: FieldProps & { showRules?: boolean; value: string }) {
  const [shown, setShown] = useState(false);
  const rules = passwordRules(value);
  return (
    <Field
      {...rest}
      value={value}
      type={shown ? "text" : "password"}
      maxLength={72}
      trailing={
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-label={shown ? "Hide password" : "Show password"}
          aria-pressed={shown}
          className="grid size-11 place-items-center rounded-xl text-ink-3 transition-colors hover:bg-lav hover:text-ink"
        >
          {shown ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
        </button>
      }
      hint={
        showRules ? (
          <ul className="flex flex-wrap gap-x-4 gap-y-1" aria-label="Password requirements">
            {rules.map((r) => (
              <li key={r.label} className={`inline-flex items-center gap-1.5 transition-colors ${r.ok ? "text-[#067647]" : ""}`}>
                <span className={`grid size-4 place-items-center rounded-full transition-colors ${r.ok ? "bg-lime text-ink" : "bg-lav-2"}`}>
                  {r.ok && <Check className="size-3" strokeWidth={3.5} aria-hidden />}
                </span>
                {r.label}
                <span className="sr-only">{r.ok ? "(done)" : "(missing)"}</span>
              </li>
            ))}
          </ul>
        ) : (
          rest.hint
        )
      }
    />
  );
}

/* ---------------- messages ---------------- */

const tones = {
  error: { cls: "bg-[#fef3f2] text-[#912018] border-[#fecdca]", Icon: AlertCircle },
  success: { cls: "bg-[#f4ffd1] text-ink border-[#d9f99d]", Icon: CheckCircle2 },
  info: { cls: "bg-lav text-ink border-lav-2", Icon: Info },
};

/** An announced message. Errors use role="alert"; the rest are polite status updates. */
export function Alert({ tone = "error", children, className = "" }: { tone?: keyof typeof tones; children: ReactNode; className?: string }) {
  const { cls, Icon } = tones[tone];
  return (
    <AnimatePresence initial={false}>
      {children ? (
        <motion.div
          key="alert"
          role={tone === "error" ? "alert" : "status"}
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className={`flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-[0.9375rem] font-medium ${cls} ${className}`}
        >
          <Icon className="mt-0.5 size-5 shrink-0" aria-hidden />
          <div>{children}</div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

/* ---------------- buttons ---------------- */

export function Submit({ busy, disabled, children, variant = "lime", className = "w-full", ...rest }: { busy?: boolean; variant?: "lime" | "ink" | "outline"; children: ReactNode } & ComponentProps<"button">) {
  return (
    <button type="submit" {...rest} aria-busy={busy || undefined} disabled={busy || disabled} className={buttonClass({ variant, size: "lg", className })}>
      {busy && <LoaderCircle className="size-5 animate-spin motion-reduce:animate-none" aria-hidden />}
      {children}
    </button>
  );
}

export function Divider({ children = "or" }: { children?: ReactNode }) {
  return (
    <div className="my-6 flex items-center gap-4 text-[0.875rem] font-semibold text-ink-3" role="separator">
      <span className="h-0.5 flex-1 rounded bg-line" />
      {children}
      <span className="h-0.5 flex-1 rounded bg-line" />
    </div>
  );
}

export function GoogleButton({ onClick, busy, children = "Continue with Google" }: { onClick: () => void; busy?: boolean; children?: ReactNode }) {
  return (
    <button type="button" onClick={onClick} disabled={busy} aria-busy={busy || undefined} className={buttonClass({ variant: "outline", size: "lg", className: "w-full" })}>
      {busy ? (
        <LoaderCircle className="size-5 animate-spin motion-reduce:animate-none" aria-hidden />
      ) : (
        <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
          <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.8Z" />
          <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3a7.2 7.2 0 0 1-10.7-3.8h-4v3.1A12 12 0 0 0 12 24Z" />
          <path fill="#FBBC05" d="M5.4 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z" />
          <path fill="#EA4335" d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.4 6.6l4 3.1A7.2 7.2 0 0 1 12 4.8Z" />
        </svg>
      )}
      {children}
    </button>
  );
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="font-semibold text-purple-deep underline decoration-2 underline-offset-4 transition-colors hover:text-ink">
      {children}
    </Link>
  );
}

/* ---------------- states ---------------- */

/** Shown when the build has no Supabase settings. Honest: accounts aren't switched on yet. */
export function NotConfigured() {
  return (
    <AuthShell title="Accounts open soon" intro="MIMO accounts aren't switched on yet. This page will work as soon as they are." who="pebble" mood="thinking">
      <Alert tone="info">Sign-up, sign-in and account settings are built and waiting for MIMO&apos;s launch.</Alert>
      <Link href="/" className={buttonClass({ variant: "ink", size: "lg", className: "mt-6 w-full" })}>
        Back to MIMO
      </Link>
    </AuthShell>
  );
}

/** A quiet full-page placeholder while the session loads. */
export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="grid min-h-[70dvh] place-items-center px-6 pt-24" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-4 text-ink-3">
        <div className="animate-bob">
          <Creature id="mimo" mood="thinking" label="" className="h-16 w-auto" />
        </div>
        <p className="font-display text-[0.875rem] font-semibold">{label}</p>
      </div>
    </div>
  );
}
