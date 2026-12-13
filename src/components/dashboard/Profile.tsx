"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check } from "lucide-react";
import { nameFor, useAuth } from "@/components/auth/AuthProvider";
import { Alert, Field, Submit } from "@/components/auth/ui";
import { Creature } from "@/components/mascot/Creature";
import { CREATURES, CREW, PROFILES, type CreatureId, type CrewId } from "@/components/mascot/creatures";
import { Button } from "@/components/ui/Button";
import { checkDisplayName } from "@/lib/auth/errors";
import { supabase } from "@/lib/supabase";
import { Block, DashHeader, Tag, fmtDate, usePrefs } from "./ui";

const CREW_IDS = Object.keys(CREW) as CreatureId[];
const FAMILY_IDS = (Object.keys(CREATURES) as CreatureId[]).filter((id) => !CREW_IDS.includes(id));

export function Profile() {
  const { user, profile, profileStatus, refreshProfile } = useAuth();
  const [prefs] = usePrefs();
  const savedName = profile?.display_name ?? "";
  const savedAvatar = (profile?.avatar as CreatureId | null) ?? "mimo";
  const [name, setName] = useState(savedName);
  const [pick, setPick] = useState<CreatureId>(savedAvatar);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const loaded = useRef(false);

  // Fill the form once the profile arrives (and not again, so typing isn't overwritten).
  useEffect(() => {
    if (profile && !loaded.current) {
      loaded.current = true;
      setName(profile.display_name ?? "");
      setPick((profile.avatar as CreatureId | null) ?? "mimo");
    }
  }, [profile]);

  const dirty = name.trim() !== savedName || pick !== savedAvatar;

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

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
    const p = await refreshProfile();
    if (p) {
      setName(p.display_name ?? "");
      setPick((p.avatar as CreatureId | null) ?? "mimo");
    }
    setMsg({ tone: "success", text: "Saved. Your profile is updated on every device you use." });
  }

  function reset() {
    setName(savedName);
    setPick(savedAvatar);
    setError(null);
    setMsg(null);
  }

  const shown = name.trim() || nameFor(user, null);
  const crew = pick in PROFILES ? PROFILES[pick as CrewId] : null;

  return (
    <div className="space-y-10">
      <DashHeader eyebrow="My profile" title="How MIMO knows you">
        Your name and crew member show up across your account, on every device you sign in on.
      </DashHeader>

      <form onSubmit={save} noValidate className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_300px] xl:items-start">
        <div className="space-y-10">
          <Block title="Your name" intro="What MIMO calls you. Up to 60 characters.">
            <Field
              id="pf-name"
              label="Display name"
              autoComplete="nickname"
              maxLength={60}
              value={name}
              disabled={profileStatus !== "ready" && profileStatus !== "error"}
              onChange={(e) => {
                setName(e.target.value);
                setMsg(null);
              }}
              error={error}
              className="max-w-[26rem]"
            />
          </Block>

          <Block title="Your crew member" intro="Your picture across MIMO. The crew double as MIMO's personalities.">
            <fieldset>
              <legend className="sr-only">Profile picture</legend>
              <Grid label="The crew" ids={CREW_IDS} pick={pick} setPick={(id) => (setPick(id), setMsg(null))} />
              <Grid label="The extended family" ids={FAMILY_IDS} pick={pick} setPick={(id) => (setPick(id), setMsg(null))} className="mt-7" />
            </fieldset>
          </Block>

          <Block title="Account details" intro="Your email is how you sign in. Contact us to change it.">
            <dl className="grid gap-x-8 gap-y-4 text-[0.9375rem] sm:grid-cols-3">
              <div className="min-w-0">
                <dt className="text-ink-3">Email</dt>
                <dd className="font-semibold break-all">{user?.email}</dd>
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
          </Block>
        </div>

        {/* Live preview + save: sticks beside the form on wide screens */}
        <aside className="xl:sticky xl:top-[104px]">
          <div className="rounded-[28px] bg-lav p-6">
            <p className="font-display text-[0.75rem] font-bold tracking-[0.08em] text-purple-deep uppercase">Preview</p>
            <div className="mt-4 flex items-center gap-4 xl:flex-col xl:items-start">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={pick}
                  initial={{ scale: 0.6, rotate: -10, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  exit={{ scale: 0.6, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 380, damping: 20 }}
                  className="grid size-20 shrink-0 place-items-center rounded-[24px] bg-white xl:size-28"
                >
                  <Creature id={pick} mood="happy" track={prefs.mascotFollow} label="" className="h-[66%] w-auto" />
                </motion.span>
              </AnimatePresence>
              <div className="min-w-0">
                <p className="truncate font-display text-[1.35rem] font-bold">Hi, {shown}</p>
                <p className="text-[0.9375rem] text-ink-2">
                  {CREATURES[pick].name}
                  {crew && <> · {crew.vibe}</>}
                </p>
              </div>
            </div>
            {crew && <p className="mt-4 text-[0.9375rem] text-ink-2">“{crew.line}”</p>}
          </div>

          <div className="mt-5 space-y-3">
            <Alert tone={msg?.tone}>{msg?.text}</Alert>
            <div className="flex flex-col gap-3 sm:flex-row xl:flex-col">
              <Submit busy={busy} variant="ink" className="w-full sm:w-auto xl:w-full">
                Save profile
              </Submit>
              <Button variant="ghost" onClick={reset} disabled={!dirty || busy} className="sm:w-auto xl:w-full">
                Undo changes
              </Button>
            </div>
            <p className="text-[0.8125rem] text-ink-3" aria-live="polite">
              {dirty ? "You have unsaved changes." : "Everything's saved."}
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}

function Grid({ label, ids, pick, setPick, className = "" }: { label: string; ids: CreatureId[]; pick: CreatureId; setPick: (id: CreatureId) => void; className?: string }) {
  return (
    <div className={className}>
      <p className="mb-3 flex items-center gap-2 font-display text-[0.875rem] font-semibold">
        {label}
        {label === "The crew" && <Tag>Personalities</Tag>}
      </p>
      <div className="grid grid-cols-3 gap-2.5 min-[420px]:grid-cols-4 sm:grid-cols-5">
        {ids.map((id) => (
          <label key={id} className="group relative cursor-pointer">
            <input type="radio" name="avatar" value={id} checked={pick === id} onChange={() => setPick(id)} className="peer sr-only" />
            <span className="flex aspect-square items-center justify-center rounded-[20px] border-2 border-transparent bg-lav transition-[background-color,border-color,translate] duration-200 group-hover:-translate-y-0.5 peer-checked:border-ink peer-checked:bg-lav-2 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-purple-strong">
              <Creature id={id} mood={pick === id ? "happy" : "hi"} label="" className="h-[60%] w-auto transition-transform duration-300 ease-[var(--ease-spring)] group-hover:scale-110" />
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
    </div>
  );
}
