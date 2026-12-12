"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Mimo, type Expression } from "@/components/mascot/Mimo";
import { Blob, Wave } from "./Shapes";

const moods: { e: Expression; name: string; text: string; r: string }[] = [
  { e: "hi", name: "Hello", text: "Waves when you arrive, so every chat starts with a friendly face.", r: "-rotate-6" },
  { e: "thinking", name: "Thinking", text: "Spins its sprout while it works through a tricky question. You'll know it's on it.", r: "rotate-3" },
  { e: "happy", name: "Delighted", text: "Lights up when you crack a problem or land on a great idea.", r: "-rotate-2" },
  { e: "curious", name: "Curious", text: "Tilts its head when there's more to explore. Go on, ask the follow-up.", r: "rotate-6" },
  { e: "surprised", name: "Surprised", text: "Sprout shoots up when you teach it something new.", r: "rotate-2" },
  { e: "love", name: "Smitten", text: "Hearts in its eyes when you say thank you. It notices.", r: "-rotate-3" },
  { e: "wink", name: "Cheeky", text: "Has a sense of humour, and knows when to use it.", r: "rotate-[5deg]" },
  { e: "sleepy", name: "Sleepy", text: "Droops a little around 2am. It'll still help, but maybe get some rest.", r: "-rotate-[5deg]" },
];

const facts = [
  ["Species", "Chatterbug"],
  ["Likes", "Good questions, bad puns"],
  ["Dislikes", "Paywalls, blank boxes"],
  ["Superpower", "Explaining anything"],
];

function Everywhere() {
  const tiles = [
    {
      label: "App icon",
      art: (
        <div className="grid size-28 place-items-center rounded-[30px] bg-lime shadow-[0_14px_30px_-14px_rgb(32_22_51/0.45)]">
          <Mimo expression="hi" track={false} float={false} shadow={false} label="" className="w-[76%]" />
        </div>
      ),
    },
    {
      label: "Chat avatar",
      art: (
        <div className="flex items-end gap-2">
          <Mimo expression="happy" track={false} float={false} shadow={false} label="" className="size-12 shrink-0" />
          <p className="rounded-[20px] rounded-bl-[6px] bg-white px-4 py-2.5 font-medium shadow-[0_8px_20px_-12px_rgb(32_22_51/0.35)]">Got it!</p>
        </div>
      ),
    },
    {
      label: "Thinking loader",
      art: (
        <div className="flex items-center gap-3 rounded-full bg-white py-2 pr-5 pl-2 shadow-[0_8px_20px_-12px_rgb(32_22_51/0.35)]">
          <Mimo expression="thinking" track={false} float={false} shadow={false} label="" className="size-14" />
          <span className="font-medium text-ink-2">Mimo is thinking…</span>
        </div>
      ),
    },
    {
      label: "Stickers",
      art: (
        <div className="rotate-[-8deg] rounded-full bg-white p-3 shadow-[0_10px_24px_-12px_rgb(32_22_51/0.45)]">
          <Mimo expression="love" track={false} float={false} shadow={false} label="" className="size-24" />
        </div>
      ),
    },
  ];
  return (
    <div className="mt-24">
      <h3 className="text-[clamp(1.5rem,2.6vw,2rem)] font-bold">One face, everywhere you meet MIMO.</h3>
      <ul className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map((t) => (
          <li key={t.label} className="flex flex-col items-center justify-between gap-5 rounded-[32px] bg-white/60 px-4 pt-8 pb-5">
            <div className="grid min-h-32 place-items-center">{t.art}</div>
            <span className="font-display text-[0.8125rem] font-semibold text-ink-2">{t.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function MeetMimo() {
  const [m, setM] = useState(moods[0]);

  return (
    <section id="about" aria-labelledby="about-title" className="relative">
      <Wave className="text-lav" />
      <div className="bg-lav px-[max(5vw,16px)] pt-14 pb-24 sm:pt-20 sm:pb-32">
        <div className="mx-auto max-w-[1280px] xl:px-8">
          <div className="grid items-center gap-14 lg:grid-cols-[1fr_1fr] lg:gap-20">
            {/* Big Mimo + ID card */}
            <div className="relative order-2 lg:order-1">
              <Blob variant={1} className="absolute inset-[4%] h-[92%] w-[92%] text-white" />
              <Mimo expression={m.e} className="relative mx-auto h-auto w-[min(100%,440px)] p-[8%]" label={`Mimo looking ${m.name.toLowerCase()}`} />
              <dl className="relative mx-auto -mt-10 max-w-[20rem] rotate-[-3deg] rounded-[28px] bg-white p-5 shadow-[0_18px_40px_-20px_rgb(32_22_51/0.4)] lg:mr-0 lg:-mt-16">
                <p className="mb-3 flex items-center justify-between font-display text-[0.8125rem] font-bold">
                  Mimo <span className="rounded-full bg-lime px-2.5 py-1 text-[0.6875rem]">ID card</span>
                </p>
                {facts.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3 border-t border-line py-2 text-[0.9375rem]">
                    <dt className="text-ink-3">{k}</dt>
                    <dd className="text-right font-semibold">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Copy + sticker sheet */}
            <div className="order-1 lg:order-2">
              <h2 id="about-title" className="text-[clamp(2.25rem,5vw,3.75rem)] leading-[1.04] font-extrabold">
                Say hello to Mimo.
              </h2>
              <p className="mt-6 max-w-[34rem] text-lg text-ink-2">
                Most AI tools are a blinking cursor in an empty box. MIMO comes with a companion: Mimo reacts as you talk, so
                a chat feels more like thinking out loud with a clever friend than filling in a form.
              </p>
              <p className="mt-4 max-w-[34rem] text-lg text-ink-2">
                Underneath the friendly face is a capable assistant. The personality makes AI feel welcoming, and it never
                gets in the way of a good answer.
              </p>

              <div role="group" aria-label="Pick one of Mimo's moods" className="mt-10 grid grid-cols-4 gap-3 sm:gap-4">
                {moods.map((x) => (
                  <button
                    key={x.name}
                    type="button"
                    aria-pressed={m.name === x.name}
                    aria-label={x.name}
                    title={x.name}
                    onClick={() => setM(x)}
                    className={`group relative grid aspect-square place-items-center rounded-full bg-white shadow-[0_8px_18px_-10px_rgb(32_22_51/0.4)] ring-ink transition-transform duration-300 ease-[var(--ease-spring)] hover:scale-110 hover:rotate-0 aria-pressed:scale-110 aria-pressed:rotate-0 aria-pressed:bg-lime aria-pressed:ring-[3px] ${x.r}`}
                  >
                    <Mimo expression={x.e} track={false} float={false} shadow={false} label="" className="w-[78%]" />
                  </button>
                ))}
              </div>
              <div className="mt-7 min-h-[5.5rem]" aria-live="polite">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={m.name}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                  >
                    <p className="font-display text-[0.875rem] font-bold text-purple-deep">{m.name}</p>
                    <p className="mt-1 max-w-[30rem] text-xl font-semibold leading-snug">{m.text}</p>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>

          <Everywhere />
        </div>
      </div>
      <Wave flip className="text-lav" />
    </section>
  );
}
