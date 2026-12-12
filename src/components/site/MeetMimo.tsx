"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Mimo, type Expression } from "@/components/mascot/Mimo";

const moods: { e: Expression; name: string; text: string }[] = [
  { e: "hi", name: "Hello", text: "Waves when you arrive, so every chat starts with a friendly face." },
  { e: "thinking", name: "Thinking", text: "Squints a little while it works through a tricky question. You'll know it's on it." },
  { e: "happy", name: "Delighted", text: "Lights up when you crack a problem or land on a great idea." },
  { e: "curious", name: "Curious", text: "Tilts its head when there's more to explore. Go on, ask the follow-up." },
  { e: "surprised", name: "Surprised", text: "Honestly impressed when you teach it something new." },
  { e: "sleepy", name: "Sleepy", text: "Gets drowsy around 2am. It'll still help, but maybe you should get some rest." },
];

const facts = [
  ["Likes", "Good questions, bad puns, lavender"],
  ["Dislikes", "Paywalls and blank text boxes"],
  ["Superpower", "Explaining anything, at any level"],
];

export function MeetMimo() {
  const [m, setM] = useState(moods[0]);

  return (
    <section
      id="about"
      aria-labelledby="about-title"
      className="relative overflow-hidden bg-[linear-gradient(180deg,#05071a_0%,#120f3d_40%,#0c0d2e_100%)] px-[max(5vw,16px)] py-24 sm:py-32"
    >
      <div className="mx-auto grid max-w-[1240px] items-center gap-14 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
        {/* Stage */}
        <div className="order-2 lg:order-1">
          <div className="relative">
            <div
              aria-hidden
              className="absolute inset-x-[6%] bottom-[2%] h-[38%] rounded-[50%] bg-[radial-gradient(closest-side,rgb(122_98_255/0.55),rgb(122_98_255/0.12)_70%,transparent)]"
            />
            <div aria-hidden className="absolute inset-x-[14%] bottom-[5%] h-[14%] rounded-[50%] border border-lav-300/30 bg-[linear-gradient(180deg,#2a2378,#12134a)]" />
            <Mimo expression={m.e} className="relative mx-auto h-auto w-[min(100%,460px)]" label={`Mimo looking ${m.name.toLowerCase()}`} />
          </div>

          <dl className="relative mt-12 grid gap-px overflow-hidden rounded-[22px] border border-line bg-line sm:grid-cols-3">
            {facts.map(([k, v]) => (
              <div key={k} className="bg-night-900 px-4 py-3">
                <dt className="text-sm text-subtle">{k}</dt>
                <dd className="font-display font-semibold text-lav-100">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Copy + mood picker */}
        <div className="order-1 lg:order-2">
          <h2 id="about-title" className="text-[clamp(2.25rem,4.6vw,3.5rem)] leading-[1.05] font-bold text-lav-50">
            Say hello to Mimo.
          </h2>
          <p className="mt-6 max-w-[34rem] text-lg text-muted">
            Most AI tools are a blinking cursor in an empty box. MIMO comes with a companion: Mimo reacts as you talk, so a
            chat feels more like thinking out loud with a clever friend than filling in a form.
          </p>
          <p className="mt-4 max-w-[34rem] text-lg text-muted">
            Underneath the friendly face is a capable assistant. The personality is there to make AI feel welcoming, and it
            never gets in the way of a good answer.
          </p>

          <div role="group" aria-label="Pick one of Mimo's moods" className="mt-10 grid grid-cols-3 gap-2.5 sm:grid-cols-6 lg:grid-cols-3">
            {moods.map((x) => (
              <button
                key={x.name}
                type="button"
                aria-pressed={m.name === x.name}
                onClick={() => setM(x)}
                className="flex flex-col items-center gap-1 rounded-2xl border border-line bg-night-900/60 px-2 pt-3 pb-2.5 text-[0.9rem] font-semibold text-muted transition-colors hover:border-lav-300/40 hover:text-text aria-pressed:border-lav-300 aria-pressed:bg-lav-200 aria-pressed:text-night-950"
              >
                <Mimo expression={x.e} track={false} float={false} shadow={false} className="h-14 w-auto" label="" />
                {x.name}
              </button>
            ))}
          </div>
          <AnimatePresence mode="wait">
            <motion.p
              key={m.name}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              aria-live="polite"
              className="mt-6 min-h-[3.4em] max-w-[30rem] font-display text-xl leading-snug font-semibold text-lav-100"
            >
              {m.text}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
