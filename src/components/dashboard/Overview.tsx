"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ArrowUpRight, Check, Circle, FlaskConical, MessageCircle, Sparkles, UserRound, type LucideIcon } from "lucide-react";
import { nameFor, useAuth } from "@/components/auth/AuthProvider";
import { Alert } from "@/components/auth/ui";
import { Creature, type Mood } from "@/components/mascot/Creature";
import { CREATURES, PROFILES, type CreatureId, type CrewId } from "@/components/mascot/creatures";
import { PLANS } from "@/lib/plans";
import { Block, Empty, Tag, fmtDate, useAvatar, usePrefs } from "./ui";

/* The extended family isn't a set of personalities, but they still say hello. */
const FAMILY_LINES: Partial<Record<CreatureId, string>> = {
  nib: "I've been sharpening my ideas. Want one?",
  wedge: "Pointing you in the right direction since forever.",
  bean: "Tiny bean, big plans. Let's go!",
  drip: "Hot take incoming. In a good way.",
  puddle: "I'm easygoing. Take your time.",
  lemon: "When life gives you questions, ask me.",
  peanut: "Two heads in one. Double the thinking.",
  scoop: "One scoop of help, coming right up.",
  tofu: "I go with everything. Try me.",
};

const HELLO: string[] = ["Hey, that tickles!", "Oh hi again!", "Boop received.", "Still here. Still smiling."];
const MOODS: Mood[] = ["happy", "surprised", "hi", "happy"];

function greeting(d = new Date()) {
  const h = d.getHours();
  return h < 5 ? "Up late" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export function Overview() {
  const { user, profile } = useAuth();
  const params = useSearchParams();
  const welcome = params.get("welcome") === "1";
  const avatar = useAvatar();
  const [prefs] = usePrefs();
  const [boops, setBoops] = useState(0);
  if (!user) return null;

  const name = nameFor(user, profile);
  const plan = PLANS[profile?.plan ?? "free"];
  const crew = avatar in PROFILES ? PROFILES[avatar as CrewId] : null;
  const line = boops === 0 ? (crew?.line ?? FAMILY_LINES[avatar] ?? "Hi! Good to see you.") : HELLO[(boops - 1) % HELLO.length];

  const steps = [
    { done: !!profile?.display_name, label: "Choose what MIMO calls you", href: "/account/profile/" },
    { done: !!profile?.avatar, label: "Pick your crew member", href: "/account/profile/" },
  ];
  const setupLeft = steps.filter((s) => !s.done).length;

  return (
    <div className="space-y-12">
      {/* Hello */}
      <section className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-5 gap-y-4 sm:gap-x-8">
        <div className="relative w-fit sm:row-span-2">
          <motion.button
            type="button"
            onClick={() => setBoops((b) => b + 1)}
            whileHover={{ rotate: -4, scale: 1.03 }}
            whileTap={{ scale: 0.92 }}
            transition={{ type: "spring", stiffness: 380, damping: 16 }}
            aria-label={`Say hi to ${CREATURES[avatar].name}`}
            className="grid size-20 place-items-center rounded-[26px] bg-lime sm:size-36 sm:rounded-[34px]"
          >
            <motion.span
              key={boops}
              initial={boops ? { y: -14 } : false}
              animate={{ y: 0 }}
              transition={{ type: "spring", stiffness: 500, damping: 12 }}
              className="block h-[66%]"
            >
              <Creature id={avatar} mood={boops ? MOODS[boops % MOODS.length] : "hi"} track={prefs.mascotFollow} label="" className="h-full w-auto" />
            </motion.span>
          </motion.button>
        </div>
        <div className="min-w-0 sm:self-end">
          <p className="font-display text-[0.75rem] font-bold tracking-[0.08em] text-purple-deep uppercase">{greeting()}</p>
          <h1 className="mt-2 text-[clamp(2.1rem,5vw,3.25rem)] leading-[1.02] font-extrabold tracking-tight" data-testid="account-name">
            <span className="block truncate">Hi, {name}</span>
          </h1>
        </div>
        <div className="col-span-2 sm:col-span-1 sm:col-start-2 sm:self-start">
          <p className="min-h-[1.75rem] text-[1.0625rem] text-ink-2" aria-live="polite">
            <span className="font-semibold text-ink">{CREATURES[avatar].name}:</span>{" "}
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={line}
                className="inline-block"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
              >
                “{line}”
              </motion.span>
            </AnimatePresence>
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Tag tone="lime">{plan.name}</Tag>
            <span className="text-[0.875rem] text-ink-3">Member since {fmtDate(profile?.created_at ?? user.created_at)}</span>
          </div>
        </div>
      </section>

      {welcome && (
        <Alert tone="success">Welcome to MIMO! Your free account is ready. Make it yours: pick a name and a crew member in your profile.</Alert>
      )}

      {/* Setup: only real, checkable steps; hidden once they're done */}
      {setupLeft > 0 && (
        <section aria-labelledby="setup-title" className="rounded-[28px] bg-lav p-5 sm:p-7">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="setup-title" className="text-[1.25rem] font-bold">
              Make MIMO yours
            </h2>
            <span className="font-display text-[0.875rem] font-semibold text-ink-3">
              {steps.length - setupLeft} of {steps.length} done
            </span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white" aria-hidden>
            <motion.div
              className="h-full rounded-full bg-purple"
              initial={{ width: 0 }}
              animate={{ width: `${((steps.length - setupLeft) / steps.length) * 100}%` }}
              transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {steps.map((s) => (
              <li key={s.label}>
                <Link
                  href={s.href}
                  className={`group flex min-h-12 items-center gap-3 rounded-2xl bg-white px-4 py-3 font-semibold transition-transform hover:-translate-y-0.5 ${s.done ? "text-ink-3" : ""}`}
                >
                  {s.done ? (
                    <span className="grid size-6 place-items-center rounded-full bg-lime">
                      <Check className="size-3.5" strokeWidth={3.5} aria-hidden />
                    </span>
                  ) : (
                    <Circle className="size-6 text-lav-3" aria-hidden />
                  )}
                  <span className={s.done ? "line-through decoration-2" : ""}>{s.label}</span>
                  <span className="sr-only">{s.done ? "(done)" : "(to do)"}</span>
                  {!s.done && <ArrowRight className="ml-auto size-4 transition-transform group-hover:translate-x-1" aria-hidden />}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Quick actions */}
      <section aria-labelledby="quick-title">
        <h2 id="quick-title" className="sr-only">
          Quick actions
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Action href="/account/chats/" icon={MessageCircle} title="Start a conversation" note="Opens at launch" tone="ink" who="flick" />
          <Action href="/labs/" icon={FlaskConical} title="Explore Labs" note="What we're testing" tone="lime" who="drip" />
          <Action href="/account/profile/" icon={UserRound} title="Manage profile" note="Name and crew member" tone="lav" who={avatar} />
          <Action href="/pricing/" icon={Sparkles} title="Explore plans" note="Free, Plus and Pro" tone="line" who="bean" />
        </ul>
      </section>

      <div className="grid gap-12 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] xl:gap-10">
        {/* Recent chats */}
        <Block
          title="Recent conversations"
          action={
            <Link href="/account/chats/" className="inline-flex min-h-11 items-center gap-1 font-display text-[0.875rem] font-semibold text-purple-deep hover:underline">
              All chats <ArrowRight className="size-4" aria-hidden />
            </Link>
          }
        >
          <Empty title="No conversations yet" who="moon">
            The MIMO chat opens at launch, right here in your account. Your conversations will show up in this spot.
          </Empty>
        </Block>

        {/* Usage */}
        <Block title="Your usage" intro={`${plan.name} allowances`}>
          <div className="rounded-[24px] bg-lav p-5">
            <dl className="grid grid-cols-2 gap-4">
              <Stat label="Conversations" />
              <Stat label="Messages" />
            </dl>
            <p className="mt-4 text-[0.9375rem] text-ink-2">
              Nothing is counted yet, because there&apos;s nothing to count: usage starts when the chat opens. Your allowance will show here, with
              how much is left.
            </p>
          </div>
        </Block>
      </div>

      {/* What's included */}
      <Block
        title={`Included in ${plan.name}`}
        action={
          <Link href="/account/plan/" className="inline-flex min-h-11 items-center gap-1 font-display text-[0.875rem] font-semibold text-purple-deep hover:underline">
            Your plan <ArrowRight className="size-4" aria-hidden />
          </Link>
        }
      >
        <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2 xl:grid-cols-3">
          {plan.features.map((f) => (
            <li key={f} className="flex items-start gap-2.5 text-[0.9375rem]">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-lime">
                <Check className="size-3" strokeWidth={3.5} aria-hidden />
              </span>
              {f}
            </li>
          ))}
        </ul>
      </Block>
    </div>
  );
}

function Stat({ label }: { label: string }) {
  return (
    <div>
      <dt className="text-[0.875rem] text-ink-3">{label}</dt>
      <dd className="mt-1 font-display text-[1.75rem] leading-none font-bold text-ink-3" aria-label="Not counted yet">
        —
      </dd>
    </div>
  );
}

const TONES = {
  ink: "bg-ink text-white",
  lime: "bg-lime text-ink",
  lav: "bg-lav text-ink",
  line: "border-2 border-line bg-white text-ink",
};

function Action({ href, icon: Icon, title, note, tone, who }: { href: string; icon: LucideIcon; title: string; note: string; tone: keyof typeof TONES; who: CreatureId }) {
  return (
    <li>
      <Link
        href={href}
        className={`group relative flex h-full min-h-[8.5rem] flex-col justify-between overflow-hidden rounded-[26px] p-5 transition-transform duration-300 ease-[var(--ease-spring)] hover:-translate-y-1 ${TONES[tone]}`}
      >
        <span className="flex items-center justify-between">
          <Icon className="size-5" aria-hidden />
          <ArrowUpRight className="size-5 opacity-60 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" aria-hidden />
        </span>
        <span className="relative z-10 pr-10">
          <span className="block font-display text-[1.0625rem] leading-tight font-bold">{title}</span>
          <span className={`mt-1 block text-[0.875rem] ${tone === "ink" ? "text-white/70" : "text-ink-3"}`}>{note}</span>
        </span>
        <span className="pointer-events-none absolute -right-3 -bottom-4 h-16 w-16 transition-transform duration-300 ease-[var(--ease-spring)] group-hover:-translate-y-2 group-hover:-rotate-6">
          <Creature id={who} mood="happy" label="" className="h-full w-auto" />
        </span>
      </Link>
    </li>
  );
}
