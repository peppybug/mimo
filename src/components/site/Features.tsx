"use client";

import { useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { Mimo, type Expression, type Prop } from "@/components/mascot/Mimo";
import { Blob } from "./Shapes";

/* ---------- Story panel: conversations ---------- */

const chat = [
  { me: true, t: "Can you explain black holes like I’m ten?" },
  { me: false, t: "Picture a cosmic drain so strong that even light can’t climb back out. Want the slightly nerdier version?" },
  { me: true, t: "Yes please. Go nerdier." },
  { me: false, t: "Deal. It starts with how heavy things bend space itself…" },
];

function Conversations() {
  return (
    <div className="relative overflow-hidden rounded-[40px] bg-lav px-6 py-10 sm:px-12 sm:py-14 lg:px-16">
      <div className="grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <div>
          <h3 className="text-[clamp(1.75rem,3vw,2.4rem)] leading-[1.1] font-bold">Smart AI conversations</h3>
          <p className="mt-4 max-w-[30rem] text-lg text-ink-2">
            Ask the big question, the small one, or the one you&apos;ve been too shy to ask. MIMO follows the thread, keeps
            up with follow-ups and explains things at the level you want.
          </p>
        </div>
        <figure className="relative flex flex-col gap-3 text-[1rem]">
          {chat.map((m, i) =>
            m.me ? (
              <p key={i} className="ml-auto max-w-[82%] rounded-[22px] rounded-br-[6px] bg-ink px-4 py-3 text-white">
                {m.t}
              </p>
            ) : (
              <div key={i} className="flex items-end gap-2">
                <Mimo expression={i === 1 ? "happy" : "wink"} track={false} float={false} shadow={false} label="" className="size-11 shrink-0" />
                <p className="max-w-[82%] rounded-[22px] rounded-bl-[6px] bg-white px-4 py-3 text-ink shadow-[0_8px_24px_-14px_rgb(32_22_51/0.3)]">
                  {m.t}
                </p>
              </div>
            ),
          )}
          <figcaption className="mt-1 text-right text-sm text-ink-3">Example conversation</figcaption>
        </figure>
      </div>
    </div>
  );
}

/* ---------- Sticker features ---------- */

function Sticker({
  expression,
  prop,
  blob,
  tint,
  children,
}: {
  expression: Expression;
  prop?: Prop;
  blob: 1 | 2 | 3;
  tint: string;
  children?: ReactNode;
}) {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[15rem]">
      <Blob variant={blob} className={`absolute inset-0 h-full w-full ${tint}`} />
      <div className="absolute inset-[12%] transition-transform duration-500 ease-[var(--ease-spring)] group-hover:-translate-y-2 group-hover:-rotate-3">
        <Mimo expression={expression} prop={prop} track={false} label="" className="h-full w-full" />
      </div>
      {children}
    </div>
  );
}

function Item({ title, children, art, className = "" }: { title: string; children: ReactNode; art: ReactNode; className?: string }) {
  return (
    <article className={`group flex flex-col gap-6 ${className}`}>
      {art}
      <div>
        <h3 className="text-[1.375rem] leading-tight font-bold">{title}</h3>
        <div className="mt-2.5 text-ink-2">{children}</div>
      </div>
    </article>
  );
}

const personas: { name: string; e: Expression; line: string }[] = [
  { name: "Cheerful", e: "happy", line: "Let’s do this! Here’s a plan, with snack breaks built in." },
  { name: "Focused", e: "thinking", line: "Three steps. No fluff. Start with the first one." },
  { name: "Curious", e: "curious", line: "Ooh, why do you think that is? Let’s dig in." },
  { name: "Playful", e: "wink", line: "Sure thing. I’ll just add a little flair." },
];

function Personalities() {
  const [p, setP] = useState(personas[0]);
  return (
    <article className="group grid items-center gap-8 rounded-[40px] border-2 border-line p-6 sm:grid-cols-[0.9fr_1.1fr] sm:p-10 lg:col-span-2">
      <div className="relative">
        <Sticker expression={p.e} blob={3} tint="text-lime" />
      </div>
      <div>
        <h3 className="text-[1.375rem] leading-tight font-bold">Multiple AI personalities</h3>
        <p className="mt-2.5 text-ink-2">Pick the vibe that suits the moment, from calm and focused to wonderfully silly.</p>
        <div role="group" aria-label="Choose a personality" className="mt-6 flex flex-wrap gap-2">
          {personas.map((x) => (
            <button
              key={x.name}
              type="button"
              aria-pressed={p.name === x.name}
              onClick={() => setP(x)}
              className="min-h-11 rounded-full border-2 border-line bg-white px-4 font-display text-[0.8125rem] font-semibold text-ink-2 transition-[transform,background-color,border-color,color] duration-200 hover:-translate-y-0.5 hover:border-lav-3 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"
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
            aria-live="polite"
            className="mt-5 min-h-[3.2em] rounded-[22px] rounded-tl-[6px] bg-lav px-4 py-3 font-medium text-ink"
          >
            “{p.line}”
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
        <div className="max-w-[46rem]">
          <h2 id="features-title" className="text-[clamp(2.25rem,5vw,3.75rem)] leading-[1.04] font-extrabold">
            A sharp mind with a soft side.
          </h2>
          <p className="mt-5 max-w-[34rem] text-xl text-ink-2">
            MIMO pairs capable AI with a character you&apos;ll actually enjoy talking to. Here&apos;s what it brings to every
            chat.
          </p>
        </div>

        <div className="mt-14">
          <Conversations />
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <Personalities />
          <article className="group flex flex-col justify-between gap-6 rounded-[40px] bg-ink p-8 text-white sm:p-10">
            <div className="relative mx-auto aspect-square w-full max-w-[13rem]">
              <Blob variant={2} className="absolute inset-0 h-full w-full text-purple-strong" />
              <div className="absolute inset-[12%] transition-transform duration-500 ease-[var(--ease-spring)] group-hover:translate-x-3">
                <Mimo expression="happy" prop="speed" track={false} label="" className="h-full w-full" />
              </div>
            </div>
            <div>
              <h3 className="text-[1.375rem] leading-tight font-bold">Fast responses</h3>
              <p className="mt-2.5 text-white/80">Answers start arriving in moments, so the conversation keeps its flow.</p>
            </div>
          </article>
        </div>

        <div className="mt-20 grid gap-x-10 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
          <Item title="Creative assistance" art={<Sticker expression="happy" prop="pencil" blob={1} tint="text-lav-2" />}>
            <p>Stories, names, captions, plans and poems. Bring a spark of an idea and MIMO will help you turn it into something.</p>
          </Item>
          <Item title="A friendly AI companion" className="lg:mt-16" art={<Sticker expression="love" prop="heart" blob={2} tint="text-[#ffe3f1]" />}>
            <p>Patient, kind and never judgy, even when it&apos;s your third question about the same thing.</p>
          </Item>
          <Item title="Free access" art={<Sticker expression="wink" prop="tag" blob={3} tint="text-lav-2" />}>
            <p>Start chatting without a credit card. Fair-use limits keep MIMO free and fast for everyone.</p>
            <a
              href="#pricing"
              className="mt-3 inline-flex min-h-11 items-center gap-1.5 font-display text-[0.875rem] font-semibold text-purple-deep underline decoration-2 underline-offset-4 hover:text-ink"
            >
              How free works <ArrowRight className="size-4" strokeWidth={2.5} aria-hidden />
            </a>
          </Item>
        </div>
      </div>
    </section>
  );
}
