"use client";

import { useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { Mimo, type Expression } from "@/components/mascot/Mimo";
import { LogoMark } from "@/components/ui/Logo";

function Card({ className = "", children }: { className?: string; children: ReactNode }) {
  return (
    <article
      className={`group relative overflow-hidden rounded-[var(--radius-card)] border border-line bg-night-850 transition-[border-color,background-color] duration-300 hover:border-lav-300/30 hover:bg-[#10153a] ${className}`}
    >
      {children}
    </article>
  );
}

function Copy({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="text-[1.5rem] leading-tight font-bold text-lav-50">{title}</h3>
      <p className="mt-2.5 max-w-[34rem] text-muted">{children}</p>
    </div>
  );
}

/* 1. Conversations */
const chat = [
  { me: true, t: "Can you explain black holes like I’m ten?" },
  { me: false, t: "Picture a cosmic drain so strong that even light can’t climb back out. Want the slightly nerdier version?" },
  { me: true, t: "Yes please. Go nerdier." },
  { me: false, t: "Deal. It starts with how heavy things bend space itself…" },
];
function Conversations() {
  return (
    <Card className="md:col-span-2 lg:col-span-4">
      <div className="grid h-full gap-8 p-7 sm:p-9 md:grid-cols-[1fr_1.2fr] md:items-center">
        <Copy title="Smart AI conversations">
          Ask the big question, the small one, or the one you&apos;ve been too shy to ask. MIMO follows the thread, keeps up
          with follow-ups and explains things at the level you want.
        </Copy>
        <figure className="relative flex flex-col gap-3 text-[0.98rem]">
          <figcaption className="order-last text-right text-sm text-subtle">Example conversation</figcaption>
          {chat.map((m, i) =>
            m.me ? (
              <p key={i} className="ml-auto max-w-[85%] rounded-[20px] rounded-br-md bg-night-700 px-4 py-3 text-text">
                {m.t}
              </p>
            ) : (
              <div key={i} className="flex items-end gap-2.5">
                <LogoMark className="size-8 shrink-0" />
                <p className="max-w-[88%] rounded-[20px] rounded-bl-md bg-lav-100 px-4 py-3 text-night-950">{m.t}</p>
              </div>
            ),
          )}
        </figure>
      </div>
    </Card>
  );
}

/* 2. Personalities */
const personas: { name: string; e: Expression; line: string }[] = [
  { name: "Cheerful", e: "happy", line: "Let’s do this! Here’s a plan, with snack breaks built in." },
  { name: "Focused", e: "thinking", line: "Three steps. No fluff. Start with the first one." },
  { name: "Curious", e: "curious", line: "Ooh, why do you think that is? Let’s dig in together." },
  { name: "Playful", e: "wink", line: "Sure thing. I’ll just add a little flair." },
];

function Personalities() {
  const [p, setP] = useState(personas[0]);
  return (
    <Card className="flex flex-col lg:col-span-2">
      <div className="relative flex items-end justify-center bg-[radial-gradient(70%_80%_at_50%_100%,rgb(122_98_255/0.35),transparent)] px-6 pt-6">
        <Mimo expression={p.e} track={false} shadow={false} className="h-40 w-auto translate-y-5" label={`Mimo looking ${p.name.toLowerCase()}`} />
      </div>
      <div className="flex flex-1 flex-col gap-5 p-7 sm:p-8">
        <div role="group" aria-label="Choose a personality" className="grid grid-cols-2 gap-2">
          {personas.map((x) => (
            <button
              key={x.name}
              type="button"
              aria-pressed={p.name === x.name}
              onClick={() => setP(x)}
              className="min-h-11 rounded-[var(--radius-chip)] border border-line px-3.5 text-[0.95rem] font-semibold text-muted transition-colors hover:text-text aria-pressed:border-lav-300 aria-pressed:bg-lav-200 aria-pressed:text-night-950"
            >
              {x.name}
            </button>
          ))}
        </div>
        <AnimatePresence mode="wait">
          <motion.p
            key={p.name}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="min-h-[3.2em] font-display text-[1.125rem] leading-snug font-semibold text-lav-100"
            aria-live="polite"
          >
            “{p.line}”
          </motion.p>
        </AnimatePresence>
        <Copy title="Multiple AI personalities">Pick the vibe that suits the moment, from calm and focused to wonderfully silly.</Copy>
      </div>
    </Card>
  );
}

/* 3. Creative */
const notes = [
  { t: "Names for a tiny plant shop", c: "bg-lav-100", r: "-rotate-6 group-hover:-rotate-[10deg] group-hover:-translate-x-3" },
  { t: "A bedtime story about a shy moon", c: "bg-[#d6f2ff]", r: "rotate-2 group-hover:-translate-y-2" },
  { t: "A birthday poem for Gran", c: "bg-[#ffd9ea]", r: "rotate-[9deg] group-hover:rotate-[13deg] group-hover:translate-x-3" },
];

function Creative() {
  return (
    <Card className="lg:col-span-2">
      <div className="relative flex h-52 items-center justify-center" aria-hidden>
        {notes.map((n, i) => (
          <div
            key={n.t}
            className={`absolute w-[8.5rem] rounded-2xl ${n.c} p-3.5 font-display text-[0.95rem] leading-snug font-semibold text-night-950 shadow-[0_18px_30px_-16px_rgb(0_0_0/0.8)] transition-transform duration-500 ease-[var(--ease-out)] ${n.r}`}
            style={{ left: `calc(50% - 4.5rem + ${(i - 1) * 100}px)`, top: `${[34, 18, 46][i]}px` }}
          >
            {n.t}
          </div>
        ))}
      </div>
      <div className="p-7 pt-2 sm:p-8 sm:pt-2">
        <Copy title="Creative assistance">
          Stories, names, captions, plans and poems. Bring a spark of an idea and MIMO will help you turn it into something.
        </Copy>
      </div>
    </Card>
  );
}

/* 4. Fast */
function Fast() {
  return (
    <Card className="lg:col-span-2">
      <div className="flex h-52 flex-col justify-center gap-3.5 px-8" aria-hidden>
        {[92, 78, 56].map((w, i) => (
          <div key={w} className="h-3.5 overflow-hidden rounded-full bg-night-700" style={{ width: `${w}%` }}>
            <motion.div
              className="h-full origin-left rounded-full bg-[linear-gradient(90deg,#929dff,#cff3ff)]"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: [0, 1, 1, 0] }}
              transition={{ duration: 3.2, times: [0, 0.35, 0.85, 1], repeat: Infinity, delay: i * 0.18, ease: "easeOut" }}
            />
          </div>
        ))}
      </div>
      <div className="p-7 pt-2 sm:p-8 sm:pt-2">
        <Copy title="Fast responses">
          Answers start arriving in moments, so the conversation keeps its flow and you keep your train of thought.
        </Copy>
      </div>
    </Card>
  );
}

/* 5. Companion */
function Companion() {
  return (
    <Card className="lg:col-span-2">
      <div className="relative h-52 overflow-hidden bg-[radial-gradient(60%_90%_at_50%_100%,rgb(255_159_201/0.22),transparent)]">
        <Mimo
          expression="love"
          track={false}
          shadow={false}
          className="absolute bottom-[-46%] left-1/2 h-[150%] w-auto -translate-x-1/2 transition-transform duration-500 ease-[var(--ease-out)] group-hover:-translate-y-3"
          label="Mimo with heart eyes"
        />
      </div>
      <div className="p-7 pt-6 sm:p-8 sm:pt-6">
        <Copy title="A friendly AI companion">
          Patient, kind and never judgy, even when it&apos;s your third question about the same thing. Good company for
          deep work and late-night ideas.
        </Copy>
      </div>
    </Card>
  );
}

/* 6. Free */
function Free() {
  return (
    <Card className="md:col-span-2 lg:col-span-6">
      <div className="flex flex-col gap-6 p-7 sm:p-9 md:flex-row md:items-center md:gap-12">
        <p className="font-display text-[4.5rem] leading-none font-bold text-lav-200 sm:text-[5.5rem]" aria-hidden>
          $0
        </p>
        <div className="flex-1">
          <h3 className="text-[1.5rem] leading-tight font-bold text-lav-50">Free access</h3>
          <p className="mt-2 max-w-[40rem] text-muted">
            Start chatting without a credit card. Sensible fair-use limits keep MIMO free and fast for everyone.
          </p>
        </div>
        <a
          href="#pricing"
          className="inline-flex min-h-11 items-center gap-2 self-start rounded-full font-semibold text-lav-200 underline decoration-lav-300/40 underline-offset-4 transition-colors hover:text-lav-50 hover:decoration-lav-50 md:self-center"
        >
          How free works <ArrowRight className="size-4" strokeWidth={2.25} aria-hidden />
        </a>
      </div>
    </Card>
  );
}

export function Features() {
  return (
    <section id="features" aria-labelledby="features-title" className="relative px-[max(5vw,16px)] pt-24 pb-24 sm:pt-32">
      <div className="mx-auto max-w-[1240px]">
        <div className="grid gap-6 md:grid-cols-2 md:items-end">
          <h2 id="features-title" className="text-[clamp(2.25rem,4.6vw,3.5rem)] leading-[1.05] font-bold text-lav-50">
            A sharp mind with a soft side.
          </h2>
          <p className="max-w-[30rem] text-lg text-muted md:justify-self-end">
            MIMO pairs capable AI with a character you&apos;ll actually enjoy talking to. Here&apos;s what it brings to every
            chat.
          </p>
        </div>
        <div className="mt-14 grid gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-6">
          <Conversations />
          <Personalities />
          <Creative />
          <Fast />
          <Companion />
          <Free />
        </div>
      </div>
    </section>
  );
}
