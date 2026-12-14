"use client";

import { useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { Creature, type Mood } from "@/components/mascot/Creature";
import { CREW, PROFILES, type CrewId } from "@/components/mascot/creatures";
import { Blob } from "./Shapes";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/Reveal";
import { FoldedPhone, OpenPhone, Typing } from "./Foldable";

/* ---------- Story panel: conversations ---------- */

const chat = [
  { me: true, t: "Can you explain black holes like I’m ten?" },
  { me: false, t: "Picture a cosmic drain so strong that even light can’t climb back out. Want the slightly nerdier version?" },
  { me: true, t: "Yes please. Go nerdier." },
  { me: false, t: "Deal. It starts with how heavy things bend space itself…" },
];

/* Unfolded, the same chat carries on with room for the nerdier answer. */
const openChat = [
  ...chat.slice(0, 3),
  {
    me: false,
    t: "Deal. Heavy things bend space itself. Picture a trampoline with a bowling ball in the middle: anything rolling past curves toward it. Squeeze enough mass into a small enough space and that curve gets so steep that nothing, not even light, can climb back up. That point of no return is called the event horizon.",
  },
  { me: true, t: "Okay wait. So what’s inside?" },
];

function Conversations() {
  return (
    <div className="relative overflow-hidden rounded-[40px] bg-lav px-6 py-10 sm:px-12 sm:py-14 lg:px-16 lg:py-16">
      <div className="grid items-center gap-12 lg:grid-cols-[0.75fr_1.25fr] lg:gap-14">
        <div>
          <h3 className="text-[clamp(1.75rem,3vw,2.4rem)] leading-[1.1] font-bold">Smart AI conversations</h3>
          <p className="mt-4 max-w-[30rem] text-lg text-ink-2">
            Ask the big question, the small one, or the one you&apos;ve been too shy to ask. MIMO follows the thread, keeps
            up with follow-ups and explains things at the level you want.
          </p>
          <p className="mt-6 hidden max-w-[26rem] text-ink-3 lg:block">
            Start a chat on the go, then pick it up on a bigger screen. Your conversation is right where you left it.
          </p>
        </div>
        {/* On phones the folded device is cropped so the cover screen stays readable. */}
        <div className="ml-[-66%] w-[170%] sm:ml-0 sm:w-full">
          <FoldedPhone chat={chat} />
        </div>
      </div>

      <div className="mx-auto mt-16 max-w-[1000px] sm:mt-24">
        <OpenPhone chat={openChat} after={<Typing />} />
      </div>
      <p className="mt-8 text-center text-sm text-ink-3">Example conversation</p>
    </div>
  );
}

/* ---------- Sticker features ---------- */

function Sticker({ id, mood = "hi", blob, tint }: { id: CrewId; mood?: Mood; blob: 1 | 2 | 3; tint: string }) {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[15rem]">
      <Blob variant={blob} className={`absolute inset-0 h-full w-full ${tint}`} />
      <div className="absolute inset-[14%] transition-transform duration-500 ease-[var(--ease-spring)] group-hover:-translate-y-2 group-hover:-rotate-3">
        <Creature id={id} mood={mood} label="" className="h-full w-full" />
      </div>
    </div>
  );
}

function Item({ title, children, art, className = "" }: { title: string; children: ReactNode; art: ReactNode; className?: string }) {
  return (
    <StaggerItem as="article" className={`group flex flex-col gap-6 ${className}`}>
      {art}
      <div>
        <h3 className="text-[1.375rem] leading-tight font-bold">{title}</h3>
        <div className="mt-2.5 text-ink-2">{children}</div>
      </div>
    </StaggerItem>
  );
}

const personas: CrewId[] = ["mimo", "pebble", "flick", "moon", "boot"];
const personaMood: Record<CrewId, Mood> = { mimo: "happy", pebble: "thinking", flick: "happy", moon: "hi", boot: "surprised" };

function Personalities() {
  const [p, setP] = useState<CrewId>("mimo");
  return (
    <article className="group grid h-full items-center gap-8 rounded-[40px] border-2 border-line p-6 sm:grid-cols-[0.9fr_1.1fr] sm:p-10">
      <div className="relative">
        <Sticker id={p} mood={personaMood[p]} blob={3} tint="text-lav" />
      </div>
      <div>
        <h3 className="text-[1.375rem] leading-tight font-bold">Multiple AI personalities</h3>
        <p className="mt-2.5 text-ink-2">
          Pick the vibe that suits the moment. Every personality comes with its own little face, from calm and focused to
          wonderfully silly.
        </p>
        <div role="group" aria-label="Choose a personality" className="mt-6 flex flex-wrap gap-2">
          {personas.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={p === id}
              onClick={() => setP(id)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-line bg-white py-1 pr-4 pl-1.5 font-display text-[0.8125rem] font-semibold text-ink-2 transition-[transform,background-color,border-color,color] duration-200 hover:-translate-y-0.5 hover:border-lav-3 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"
            >
              <span className="grid size-8 place-items-center rounded-full bg-white">
                <Creature id={id} crop blink={false} label="" className="size-6" />
              </span>
              {PROFILES[id].vibe}
            </button>
          ))}
        </div>
        <AnimatePresence mode="wait">
          <motion.p
            key={p}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            aria-live="polite"
            className="mt-5 min-h-[3.2em] rounded-[22px] rounded-tl-[6px] bg-lav px-4 py-3 font-medium text-ink"
          >
            <span className="font-display text-[0.8125rem] font-bold text-purple-deep">{CREW[p].name}: </span>“{PROFILES[p].line}”
          </motion.p>
        </AnimatePresence>
      </div>
    </article>
  );
}

export function Features() {
  return (
    <section id="features" aria-labelledby="features-title" className="px-[max(5vw,16px)] pt-16 pb-28 sm:pt-24 sm:pb-36">
      <div className="mx-auto max-w-[1280px] xl:px-8">
        <Reveal className="max-w-[46rem]">
          <h2 id="features-title" className="text-[clamp(2.25rem,5vw,3.75rem)] leading-[1.04] font-extrabold">
            A sharp mind with a soft side.
          </h2>
          <p className="mt-5 max-w-[34rem] text-xl text-ink-2">
            MIMO pairs capable AI with a character you&apos;ll actually enjoy talking to. Here&apos;s what it brings to every
            chat.
          </p>
        </Reveal>

        <Reveal className="mt-14" y={40}>
          <Conversations />
        </Reveal>

        <Stagger className="mt-6 grid gap-6 lg:grid-cols-3" gap={0.12}>
          <StaggerItem className="lg:col-span-2">
            <Personalities />
          </StaggerItem>
          <StaggerItem className="flex">
          <article className="group flex w-full flex-col justify-between gap-6 rounded-[40px] bg-ink p-8 text-white sm:p-10">
            <div className="relative mx-auto aspect-square w-full max-w-[13rem]">
              <Blob variant={2} className="absolute inset-0 h-full w-full text-white/10" />
              <div className="absolute inset-[14%] transition-transform duration-500 ease-[var(--ease-spring)] group-hover:translate-x-3 group-hover:-rotate-6">
                <Creature id="boot" mood="happy" label="" className="h-full w-full" />
              </div>
            </div>
            <div>
              <h3 className="text-[1.375rem] leading-tight font-bold">Fast responses</h3>
              <p className="mt-2.5 text-white/80">Answers start arriving in moments, so the conversation keeps its flow.</p>
            </div>
          </article>
          </StaggerItem>
        </Stagger>

        <Stagger className="mt-20 grid gap-x-10 gap-y-16 sm:grid-cols-2 lg:grid-cols-3" gap={0.12}>
          <Item title="Creative assistance" art={<Sticker id="flick" mood="happy" blob={1} tint="text-lav" />}>
            <p>Stories, names, captions, plans and poems. Bring a spark of an idea and MIMO will help you turn it into something.</p>
          </Item>
          <Item title="A friendly AI companion" className="lg:mt-16" art={<Sticker id="moon" mood="happy" blob={2} tint="text-[#ffe3e3]" />}>
            <p>Patient, kind and never judgy, even when it&apos;s your third question about the same thing.</p>
          </Item>
          <Item title="Free access" art={<Sticker id="pebble" blob={3} tint="text-[#f2ffcc]" />}>
            <p>Start chatting without a credit card. Fair-use limits keep MIMO free and fast for everyone.</p>
            <a
              href="#pricing"
              className="mt-3 inline-flex min-h-11 items-center gap-1.5 font-display text-[0.875rem] font-semibold text-purple-deep underline decoration-2 underline-offset-4 hover:text-ink"
            >
              How free works <ArrowRight className="size-4" strokeWidth={2.5} aria-hidden />
            </a>
          </Item>
        </Stagger>
      </div>
    </section>
  );
}
