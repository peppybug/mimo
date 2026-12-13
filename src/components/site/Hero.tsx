"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import { Creature, type Mood } from "@/components/mascot/Creature";
import type { CrewId } from "@/components/mascot/creatures";
import { Button, buttonClass } from "@/components/ui/Button";
import { useLaunch } from "@/components/ui/LaunchDialog";
import { Blob } from "./Shapes";

const boops: { mood: Mood; crew: Mood; line: string }[] = [
  { mood: "hi", crew: "hi", line: "Hi! I’m Mimo." },
  { mood: "happy", crew: "happy", line: "Ooh, a visitor! Say hi, everyone." },
  { mood: "thinking", crew: "thinking", line: "What are we making today?" },
  { mood: "surprised", crew: "surprised", line: "Boop! That tickles." },
  { mood: "happy", crew: "hi", line: "We’re the crew. One of us for every mood." },
];

const friends: { id: CrewId; place: string; rotate: number }[] = [
  { id: "flick", place: "top-[14%] left-[2%] w-[22%]", rotate: -8 },
  { id: "pebble", place: "bottom-[4%] left-[0%] w-[26%]", rotate: 6 },
  { id: "moon", place: "top-[38%] right-[-2%] w-[22%]", rotate: 10 },
  { id: "boot", place: "bottom-[0%] right-[10%] w-[22%]", rotate: -4 },
];

const ease = [0.22, 1, 0.36, 1] as const;

export function Hero() {
  const launch = useLaunch();
  const [i, setI] = useState(0);
  const boop = boops[i];
  // As you scroll away, the copy drifts up and the crew sinks a little slower: depth without fuss.
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const copyY = useTransform(scrollYProgress, [0, 1], [0, -60]);
  const copyFade = useTransform(scrollYProgress, [0, 0.8], [1, 0.25]);
  const artY = useTransform(scrollYProgress, [0, 1], [0, 90]);

  const enter = (delay: number) => ({
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.7, delay, ease },
  });

  return (
    <section ref={ref} aria-labelledby="hero-title" className="relative overflow-hidden pt-[72px]">
      <div className="mx-auto grid max-w-[1280px] items-center gap-4 px-[max(5vw,16px)] pt-10 pb-12 sm:pt-14 lg:grid-cols-[1.1fr_1fr] lg:gap-0 lg:pt-12 lg:pb-8 xl:px-8">
        {/* Copy */}
        <motion.div style={{ y: copyY, opacity: copyFade }} className="relative z-10">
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
        </motion.div>

        {/* Mimo and the crew */}
        <motion.div style={{ y: artY }} className="relative">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 90, damping: 14, delay: 0.2 }}
          className="relative mx-auto mt-6 aspect-square w-full max-w-[min(560px,92vw)] lg:mt-0 lg:mr-0"
        >
          <Blob className="animate-spin-slow absolute inset-[4%] h-[92%] w-[92%] text-lav" />

          {/* The rest of the crew hangs around and reacts with Mimo */}
          {friends.map((f, n) => (
            <motion.div
              key={f.id}
              aria-hidden
              initial={{ opacity: 0, y: 24, rotate: 0 }}
              animate={{ opacity: 1, y: 0, rotate: f.rotate }}
              transition={{ type: "spring", stiffness: 140, damping: 12, delay: 0.5 + n * 0.09 }}
              className={`absolute ${f.place}`}
            >
              <div className="animate-bob" style={{ animationDelay: `${-n * 1.3}s` }}>
                <Creature id={f.id} mood={boop.crew} track className="h-auto w-full" label="" />
              </div>
            </motion.div>
          ))}

          <button
            type="button"
            onClick={() => setI((n) => (n + 1) % boops.length)}
            className="absolute inset-x-[22%] top-[20%] bottom-[10%] cursor-pointer rounded-[40px] focus-visible:outline-offset-[-4px]"
            aria-label="Boop Mimo"
          >
            <Creature id="mimo" mood={boop.mood} track className="h-full w-full" label="" />
          </button>

          {/* Speech bubble */}
          <div className="pointer-events-none absolute top-[2%] right-[0%] sm:right-[4%]" aria-live="polite">
            <AnimatePresence mode="wait">
              <motion.p
                key={boop.line}
                initial={{ opacity: 0, y: 10, scale: 0.85, rotate: 6 }}
                animate={{ opacity: 1, y: 0, scale: 1, rotate: 3 }}
                exit={{ opacity: 0, y: -8, scale: 0.9 }}
                transition={{ type: "spring", stiffness: 320, damping: 18 }}
                className="max-w-[13rem] rounded-[22px] rounded-bl-[6px] bg-ink px-4 py-3 font-display text-[0.95rem] leading-snug font-semibold text-white shadow-[0_12px_24px_-12px_rgb(32_22_51/0.5)]"
              >
                {boop.line}
              </motion.p>
            </AnimatePresence>
            <p className="mt-2 hidden text-right text-sm font-medium text-ink-3 sm:block">Tap Mimo to say hi</p>
          </div>
        </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
