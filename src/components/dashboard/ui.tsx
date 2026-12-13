"use client";

import { useCallback, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Creature, type Mood } from "@/components/mascot/Creature";
import type { CreatureId } from "@/components/mascot/creatures";
import { readPrefs, type Prefs } from "@/lib/preferences";
import { supabase } from "@/lib/supabase";

export const fmtDate = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "—";

export const fmtDateTime = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })
    : "—";

/** The person's chosen crew member (Mimo until they pick one). */
export function useAvatar(): CreatureId {
  const { profile } = useAuth();
  return (profile?.avatar as CreatureId | null) ?? "mimo";
}

/**
 * The person's saved preferences, and a way to change them. Saves go to profiles.preferences (RLS: only their own
 * row; column grants: only this column), merged with whatever else is stored there.
 */
export function usePrefs() {
  const { user, profile, refreshProfile } = useAuth();
  const prefs = readPrefs(profile?.preferences);
  const save = useCallback(
    async (patch: Partial<Prefs>) => {
      if (!user) return "Your session has ended. Please sign in again.";
      const next = { ...(profile?.preferences ?? {}), ...readPrefs(profile?.preferences), ...patch };
      const { error } = await supabase().from("profiles").update({ preferences: next }).eq("id", user.id);
      if (error) return "We couldn't save that. Please try again.";
      await refreshProfile();
      return null;
    },
    [user, profile, refreshProfile],
  );
  return [prefs, save] as const;
}

/** The top of each dashboard section. */
export function DashHeader({ eyebrow, title, children, side }: { eyebrow: string; title: ReactNode; children?: ReactNode; side?: ReactNode }) {
  return (
    <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <p className="font-display text-[0.75rem] font-bold tracking-[0.08em] text-purple-deep uppercase">{eyebrow}</p>
        <h1 className="mt-2 text-[clamp(1.85rem,4.2vw,2.75rem)] leading-[1.05] font-extrabold tracking-tight">{title}</h1>
        {children && <div className="mt-3 max-w-[38rem] text-[1.0625rem] text-ink-2">{children}</div>}
      </div>
      {side}
    </header>
  );
}

/**
 * A titled block. Most blocks are open (just a heading and a rule), so the page isn't a wall of boxes;
 * `tone` gives the occasional one a surface.
 */
export function Block({
  id,
  title,
  intro,
  children,
  action,
  tone = "open",
}: {
  id?: string;
  title: string;
  intro?: ReactNode;
  children: ReactNode;
  action?: ReactNode;
  tone?: "open" | "lav" | "danger";
}) {
  const surface =
    tone === "lav" ? "rounded-[28px] bg-lav p-5 sm:p-7" : tone === "danger" ? "rounded-[28px] border-2 border-[#fecdca] p-5 sm:p-7" : "border-t-2 border-line pt-7";
  return (
    <motion.section
      id={id}
      aria-labelledby={id ? `${id}-title` : undefined}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className={`scroll-mt-28 ${surface}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={id ? `${id}-title` : undefined} className="text-[1.25rem] leading-tight font-bold">
            {title}
          </h2>
          {intro && <div className="mt-1 text-[0.9375rem] text-ink-2">{intro}</div>}
        </div>
        {action}
      </div>
      <div className="mt-5">{children}</div>
    </motion.section>
  );
}

/** Honest "nothing here yet" state, with a crew member. */
export function Empty({ who = "moon", mood = "thinking", title, children, action }: { who?: CreatureId; mood?: Mood; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-[28px] border-2 border-dashed border-lav-3 p-5 sm:flex-row sm:items-center sm:p-6">
      <Creature id={who} mood={mood} label="" className="h-14 w-auto shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="font-display font-bold">{title}</p>
        {children && <div className="mt-1 text-[0.9375rem] text-ink-2">{children}</div>}
      </div>
      {action}
    </div>
  );
}

/** Small rounded label. */
export function Tag({ children, tone = "lav" }: { children: ReactNode; tone?: "lav" | "lime" | "ink" | "line" }) {
  const t = { lav: "bg-lav-2 text-purple-deep", lime: "bg-lime text-ink", ink: "bg-ink text-white", line: "border-2 border-line text-ink-3" }[tone];
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-display text-[0.6875rem] font-bold tracking-wide whitespace-nowrap uppercase ${t}`}>{children}</span>;
}

/** An on/off switch (a real checkbox underneath, so it works with keyboards and screen readers). */
export function Toggle({ id, checked, onChange, disabled, label, hint }: { id: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; label: string; hint?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-6">
      <div className="min-w-0">
        <label htmlFor={id} className="font-semibold">
          {label}
        </label>
        {hint && <p id={`${id}-hint`} className="mt-0.5 text-[0.9375rem] text-ink-3">{hint}</p>}
      </div>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input
          id={id}
          type="checkbox"
          role="switch"
          checked={checked}
          disabled={disabled}
          aria-describedby={hint ? `${id}-hint` : undefined}
          onChange={(e) => onChange(e.target.checked)}
          className="peer h-8 w-[3.25rem] cursor-pointer appearance-none rounded-full bg-lav-3 transition-colors duration-200 checked:bg-purple focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-purple-strong disabled:cursor-wait disabled:opacity-60"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute top-1 left-1 size-6 rounded-full bg-white shadow-sm transition-transform duration-300 ease-[var(--ease-spring)] peer-checked:translate-x-5"
        />
      </span>
    </div>
  );
}

/** Saves a value, remembering the result for a short-lived status message. */
export function useSaver<T>(fn: (v: T) => Promise<string | null>) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const run = useCallback(
    async (v: T, ok = "Saved.") => {
      setBusy(true);
      setMsg(null);
      const err = await fn(v);
      setBusy(false);
      setMsg(err ? { tone: "error", text: err } : { tone: "success", text: ok });
    },
    [fn],
  );
  return { busy, msg, run };
}
