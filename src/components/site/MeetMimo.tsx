"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Creature, type Mood } from "@/components/mascot/Creature";
import { CREW, FAMILY, PROFILES, type CrewId } from "@/components/mascot/creatures";
import { Blob, Wave } from "./Shapes";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/Reveal";

const crew = Object.keys(CREW) as CrewId[];

const moods: { mood: Mood; name: string }[] = [
  { mood: "hi", name: "Hello" },
  { mood: "happy", name: "Happy" },
  { mood: "thinking", name: "Thinking" },
  { mood: "surprised", name: "Surprised" },
];

const tilt = ["-rotate-6", "rotate-3", "-rotate-2", "rotate-6", "rotate-2"];

function Everywhere() {
  const tiles = [
    {
      label: "App icon",
      art: (
        <div className="grid size-28 place-items-center rounded-[30px] bg-lime shadow-[0_14px_30px_-14px_rgb(32_22_51/0.45)]">
          <Creature id="mimo" crop label="" className="w-[80%]" />
        </div>
      ),
    },
    {
      label: "Chat avatar",
      art: (
        <div className="flex items-end gap-2">
          <Creature id="mimo" mood="happy" crop label="" className="size-12 shrink-0" />
          <p className="rounded-[20px] rounded-bl-[6px] bg-white px-4 py-2.5 font-medium shadow-[0_8px_20px_-12px_rgb(32_22_51/0.35)]">Got it!</p>
        </div>
      ),
    },
    {
      label: "Thinking loader",
      art: (
        <div className="flex items-center gap-3 rounded-full bg-white py-2 pr-5 pl-2 shadow-[0_8px_20px_-12px_rgb(32_22_51/0.35)]">
          <Creature id="pebble" mood="thinking" crop label="" className="size-12" />
          <span className="font-medium text-ink-2">Pebble is thinking…</span>
        </div>
      ),
    },
    {
      label: "Stickers",
      art: (
        <div className="flex -space-x-3">
          {(["flick", "moon", "boot"] as CrewId[]).map((id, n) => (
            <div key={id} className={`rounded-full bg-white p-2 shadow-[0_10px_24px_-12px_rgb(32_22_51/0.45)] ${tilt[n]}`}>
              <Creature id={id} mood="happy" crop blink={false} label="" className="size-14" />
            </div>
          ))}
        </div>
      ),
    },
  ];
  return (
    <div className="mt-24">
      <Reveal>
        <h3 className="text-[clamp(1.5rem,2.6vw,2rem)] font-bold">Little faces, everywhere you meet MIMO.</h3>
      </Reveal>
      <Stagger as="ul" className="mt-8 grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-4" gap={0.1}>
        {tiles.map((t) => (
          <StaggerItem as="li" kind="pop" key={t.label} className="flex flex-col items-center justify-between gap-5 rounded-[32px] bg-white/60 px-4 pt-8 pb-5">
            <div className="grid min-h-32 place-items-center">{t.art}</div>
            <span className="font-display text-[0.8125rem] font-semibold text-ink-2">{t.label}</span>
          </StaggerItem>
        ))}
      </Stagger>
    </div>
  );
}

/* The extended family: no jobs yet, they mostly hang around. Boop one to say hi. */
type FamilyId = keyof typeof FAMILY;
const family = Object.keys(FAMILY) as FamilyId[];
const familyLift = ["mt-6", "mt-0", "mt-10", "mt-2", "mt-12", "mt-4", "mt-8", "mt-0", "mt-6"];
const familyTilt = [-6, 4, -2, 8, -4, 6, -8, 3, -3];
const cycle: Mood[] = ["happy", "surprised", "thinking", "hi"];

function Family() {
  const [boops, setBoops] = useState<Partial<Record<FamilyId, number>>>({});
  return (
    <div className="mt-24">
      <Reveal>
        <h3 className="text-[clamp(1.5rem,2.6vw,2rem)] font-bold">…and the extended family.</h3>
        <p className="mt-2 max-w-[34rem] text-ink-2">They don&apos;t have jobs yet. Mostly they hang around. Go on, boop one.</p>
      </Reveal>
      <Stagger as="ul" gap={0.06} className="mt-8 flex flex-wrap items-start justify-center gap-x-2 gap-y-4 sm:justify-between">
        {family.map((id, n) => {
          const k = boops[id];
          const mood = k === undefined ? "hi" : cycle[k % cycle.length];
          return (
            <StaggerItem as="li" kind="pop" key={id} className={familyLift[n]}>
              <button
                type="button"
                onClick={() => setBoops((b) => ({ ...b, [id]: (b[id] ?? -1) + 1 }))}
                aria-label={`Boop ${FAMILY[id].name}`}
                className="group flex w-[5.75rem] flex-col items-center gap-1 rounded-3xl p-1 min-[400px]:w-[6.5rem] sm:w-[7.5rem]"
              >
                <span
                  className="block w-full transition-transform duration-300 ease-[var(--ease-spring)] group-hover:-translate-y-2 group-active:scale-90"
                  style={{ rotate: `${familyTilt[n]}deg` }}
                >
                  <Creature id={id} mood={mood} label="" className="h-auto w-full" />
                </span>
                <span className="font-display text-[0.75rem] font-semibold text-ink-3">{FAMILY[id].name}</span>
              </button>
            </StaggerItem>
          );
        })}
      </Stagger>
    </div>
  );
}

export function MeetMimo() {
  const [who, setWho] = useState<CrewId>("mimo");
  const [mood, setMood] = useState<Mood>("hi");
  const c = CREW[who];
  const p = PROFILES[who];

  return (
    <section id="about" aria-labelledby="about-title" className="relative">
      <Wave className="text-lav" />
      <div className="bg-lav px-[max(5vw,16px)] pt-14 pb-24 sm:pt-20 sm:pb-32">
        <div className="mx-auto max-w-[1280px] xl:px-8">
          <div className="grid items-center gap-14 lg:grid-cols-[1fr_1fr] lg:gap-20">
            {/* Big creature + ID card */}
            <Reveal kind="pop" className="relative order-2 lg:order-1">
              <Blob variant={1} className="absolute inset-[4%] h-[92%] w-[92%] text-white" />
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={who}
                  initial={{ opacity: 0, scale: 0.6, rotate: -8 }}
                  animate={{ opacity: 1, scale: 1, rotate: 0 }}
                  exit={{ opacity: 0, scale: 0.6, rotate: 8 }}
                  transition={{ type: "spring", stiffness: 300, damping: 18 }}
                  className="relative mx-auto w-[min(100%,440px)] p-[10%]"
                >
                  <Creature id={who} mood={mood} track label={`${c.name}, the ${PROFILES[who].vibe.toLowerCase()} one`} className="h-auto w-full" />
                </motion.div>
              </AnimatePresence>
              <div className="relative mx-auto -mt-8 max-w-[20rem] rotate-[-3deg] rounded-[28px] bg-white p-5 shadow-[0_18px_40px_-20px_rgb(32_22_51/0.4)] lg:mr-0 lg:-mt-14">
                <p className="mb-3 flex items-center justify-between font-display text-[0.8125rem] font-bold">
                  {c.name} <span className="rounded-full bg-lime px-2.5 py-1 text-[0.6875rem]">ID card</span>
                </p>
                <dl>
                  {[
                    ["Personality", p.vibe],
                  ["Likes", p.likes],
                  ["Superpower", p.superpower],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3 border-t border-line py-2 text-[0.9375rem]">
                    <dt className="text-ink-3">{k}</dt>
                    <dd className="text-right font-semibold">{v}</dd>
                  </div>
                ))}
                </dl>
              </div>
            </Reveal>

            {/* Copy + pickers */}
            <Reveal className="order-1 lg:order-2">
              <h2 id="about-title" className="text-[clamp(2.25rem,5vw,3.75rem)] leading-[1.04] font-extrabold">
                Say hello to Mimo and the crew.
              </h2>
              <p className="mt-6 max-w-[34rem] text-lg text-ink-2">
                Most AI tools are a blinking cursor in an empty box. MIMO comes with a crew: five little characters, one for
                each personality, who react as you talk. A chat feels more like thinking out loud with clever friends than
                filling in a form.
              </p>
              <p className="mt-4 max-w-[34rem] text-lg text-ink-2">
                Underneath the friendly faces is a capable assistant. The personality makes AI feel welcoming, and it never
                gets in the way of a good answer.
              </p>

              <p id="crew-label" className="mt-10 font-display text-[0.8125rem] font-bold text-ink-2">
                Pick a crew member
              </p>
              <div role="group" aria-labelledby="crew-label" className="mt-3 grid grid-cols-5 gap-2.5 sm:gap-4">
                {crew.map((id, n) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={who === id}
                    aria-label={`${CREW[id].name}, ${PROFILES[id].vibe.toLowerCase()}`}
                    title={CREW[id].name}
                    onClick={() => setWho(id)}
                    className={`grid aspect-square place-items-center rounded-full bg-white shadow-[0_8px_18px_-10px_rgb(32_22_51/0.4)] ring-ink transition-transform duration-300 ease-[var(--ease-spring)] hover:scale-110 hover:rotate-0 aria-pressed:scale-110 aria-pressed:rotate-0 aria-pressed:bg-lime aria-pressed:ring-[3px] ${tilt[n]}`}
                  >
                    <Creature id={id} crop blink={false} label="" className="w-[64%]" />
                  </button>
                ))}
              </div>

              <p id="mood-label" className="mt-7 font-display text-[0.8125rem] font-bold text-ink-2">
                Try a mood
              </p>
              <div role="group" aria-labelledby="mood-label" className="mt-3 flex flex-wrap gap-2">
                {moods.map((m) => (
                  <button
                    key={m.mood}
                    type="button"
                    aria-pressed={mood === m.mood}
                    onClick={() => setMood(m.mood)}
                    className="min-h-11 rounded-full border-2 border-lav-3 bg-white px-4 font-display text-[0.8125rem] font-semibold text-ink-2 transition-[transform,background-color,border-color,color] duration-200 hover:-translate-y-0.5 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"
                  >
                    {m.name}
                  </button>
                ))}
              </div>

              <div className="mt-6 min-h-[4.5rem]" aria-live="polite">
                <AnimatePresence mode="wait">
                  <motion.p
                    key={who}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="max-w-[30rem] text-xl leading-snug font-semibold"
                  >
                    “{p.line}”
                  </motion.p>
                </AnimatePresence>
              </div>
            </Reveal>
          </div>

          <Everywhere />
          <Family />
        </div>
      </div>
      <Wave flip className="text-lav" />
    </section>
  );
}
