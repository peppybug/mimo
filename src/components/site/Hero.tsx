"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Mimo, type Expression } from "@/components/mascot/Mimo";
import { Button, buttonClass } from "@/components/ui/Button";
import { useLaunch } from "@/components/ui/LaunchDialog";
import { Blob, Squiggle } from "./Shapes";

const boops: { e: Expression; line: string }[] = [
  { e: "hi", line: "Hi! I’m Mimo." },
  { e: "happy", line: "Ooh, a visitor!" },
  { e: "curious", line: "What are we making today?" },
  { e: "wink", line: "Ask me anything. Well, almost." },
  { e: "surprised", line: "Boop! That tickles." },
  { e: "love", line: "Okay, I like you already." },
];

const ease = [0.22, 1, 0.36, 1] as const;

export function Hero() {
  const launch = useLaunch();
  const [i, setI] = useState(0);
  const boop = boops[i];

  const enter = (delay: number) => ({
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.7, delay, ease },
  });

  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden pt-[72px]">
      <div className="mx-auto grid max-w-[1280px] items-center gap-4 px-[max(5vw,16px)] pt-10 pb-12 sm:pt-14 lg:grid-cols-[1.1fr_1fr] lg:gap-0 lg:pt-12 lg:pb-8 xl:px-8">
        {/* Copy */}
        <div className="relative z-10">
          <motion.h1
            id="hero-title"
            {...enter(0.05)}
            className="text-[clamp(2.6rem,6.2vw,5.4rem)] leading-[1.02] font-extrabold text-ink"
          >
            Meet your new{" "}
            <span className="relative inline-block whitespace-nowrap">
              <motion.svg
                aria-hidden
                viewBox="0 0 300 60"
                preserveAspectRatio="none"
                className="absolute -inset-x-[4%] bottom-[2%] -z-10 h-[46%] w-[108%]"
                initial={{ clipPath: "inset(0 100% 0 0)" }}
                animate={{ clipPath: "inset(0 0% 0 0)" }}
                transition={{ duration: 0.7, delay: 0.7, ease }}
              >
                <path d="M6 30C40 12 120 8 200 12c40 2 72 6 92 14 6 10-4 22-22 24-70 8-170 6-240 2C12 50 0 42 6 30Z" fill="#C6FF00" />
              </motion.svg>
              favorite
            </span>{" "}
            AI.
          </motion.h1>
          <motion.p {...enter(0.18)} className="mt-7 max-w-[30rem] text-[1.1875rem] leading-relaxed text-ink-2 sm:text-xl">
            Powerful AI, a little personality, and a whole lot of possibilities. All in one place. Free to get started.
          </motion.p>
          <motion.div {...enter(0.3)} className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center">
            <Button size="lg" onClick={() => launch("start")}>
              Get started — it&apos;s free
            </Button>
            <a href="#features" className={buttonClass({ variant: "outline", size: "lg" })}>
              Explore MIMO
            </a>
          </motion.div>
          <motion.p {...enter(0.42)} className="mt-6 text-[0.95rem] text-ink-3">
            Free plan with fair-use limits. No credit card needed.
          </motion.p>
        </div>

        {/* Mimo's corner */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 90, damping: 14, delay: 0.2 }}
          className="relative mx-auto mt-6 w-full max-w-[min(560px,92vw)] lg:mt-0 lg:mr-0"
        >
          <Blob className="animate-spin-slow absolute inset-[2%] h-[96%] w-[96%] text-lav-2" />
          <Blob variant={2} className="absolute inset-[16%] h-[68%] w-[68%] text-lav-3/70" />
          <Squiggle className="animate-bob absolute top-[6%] left-[4%] w-16 text-purple-strong [--r:-12deg]" />
          <span aria-hidden className="animate-bob-slow absolute right-[6%] bottom-[18%] size-7 rounded-full bg-lime" />
          <span aria-hidden className="animate-bob absolute top-[20%] right-[2%] size-3.5 rounded-full bg-purple-strong [animation-delay:-2s]" />

          <button
            type="button"
            onClick={() => setI((n) => (n + 1) % boops.length)}
            className="relative block w-full cursor-pointer rounded-[48px] p-[8%] focus-visible:outline-offset-[-12px]"
            aria-label="Boop Mimo to see another expression"
          >
            <Mimo expression={boop.e} className="relative mx-auto h-auto w-full" label="" />
          </button>

          {/* Speech bubble */}
          <div className="pointer-events-none absolute top-[3%] right-[4%] sm:right-[8%]" aria-live="polite">
            <AnimatePresence mode="wait">
              <motion.p
                key={boop.line}
                initial={{ opacity: 0, y: 10, scale: 0.85, rotate: 6 }}
                animate={{ opacity: 1, y: 0, scale: 1, rotate: 3 }}
                exit={{ opacity: 0, y: -8, scale: 0.9 }}
                transition={{ type: "spring", stiffness: 320, damping: 18 }}
                className="max-w-[14rem] rounded-[22px] rounded-bl-[6px] bg-ink px-4 py-3 font-display text-[0.95rem] leading-snug font-semibold text-white shadow-[0_12px_24px_-12px_rgb(32_22_51/0.5)]"
              >
                {boop.line}
              </motion.p>
            </AnimatePresence>
            <p className="mt-2 hidden text-right text-sm font-medium text-ink-3 sm:block">Tap Mimo to say hi</p>
          </div>

          {/* Prompt stickers */}
          <p
            aria-hidden
            className="animate-bob-slow absolute bottom-[14%] -left-[2%] hidden rounded-2xl bg-white px-4 py-2.5 text-[0.95rem] font-semibold text-ink shadow-[0_10px_30px_-12px_rgb(32_22_51/0.35)] [--r:-4deg] sm:block"
          >
            Plan my week
          </p>
          <p
            aria-hidden
            className="animate-bob absolute right-[10%] bottom-[3%] hidden rounded-2xl bg-white px-4 py-2.5 text-[0.95rem] font-semibold text-ink shadow-[0_10px_30px_-12px_rgb(32_22_51/0.35)] [--r:3deg] [animation-delay:-1.5s] sm:block"
          >
            Explain black holes, simply
          </p>
        </motion.div>
      </div>
    </section>
  );
}
