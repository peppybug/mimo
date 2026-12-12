"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Mimo, type Expression } from "@/components/mascot/Mimo";
import { Button, buttonClass } from "@/components/ui/Button";
import { useLaunch } from "@/components/ui/LaunchDialog";
import { Starfield } from "./Starfield";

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
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  const boop = boops[i];

  const enter = (delay: number) => ({
    initial: { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.7, delay, ease },
  });

  return (
    <section aria-labelledby="hero-title" className="relative isolate overflow-hidden pt-[72px]">
      {/* Sky */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,#05071a_0%,#0a0d2a_45%,#1a1958_88%,#2a2378_100%)]" />
      <Starfield className="absolute inset-0 -z-10 h-full w-full" />

      {/* Atmosphere glow along the horizon, drifting slowly */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[340px] overflow-hidden">
        <div className="animate-drift absolute -inset-x-[10%] bottom-0 h-[300px] bg-[radial-gradient(50%_60%_at_50%_100%,rgb(146_157_255/0.55),transparent_70%),radial-gradient(28%_50%_at_74%_100%,rgb(255_159_201/0.28),transparent_70%),radial-gradient(30%_45%_at_22%_100%,rgb(127_212_255/0.3),transparent_70%)]" />
      </div>

      {/* Planet */}
      <div
        aria-hidden
        className="absolute left-1/2 top-[calc(100%-118px)] lg:top-[calc(100%-168px)] -z-10 aspect-square w-[max(2600px,260vw)] -translate-x-1/2 rounded-full bg-[linear-gradient(180deg,#2f2b80_0px,#171850_70px,#05071a_190px)] shadow-[inset_0_3px_0_rgb(216_205_255/0.75),inset_0_18px_40px_-10px_rgb(194_178_255/0.45),0_-6px_60px_rgb(146_157_255/0.35)]"
      />

      <div className="mx-auto grid max-w-[1240px] items-center gap-6 px-[max(5vw,16px)] pt-10 pb-[84px] sm:pt-16 lg:min-h-[min(52rem,calc(100svh-72px))] lg:grid-cols-[1.08fr_1fr] lg:gap-4 lg:pt-6 lg:pb-[132px] xl:px-0">
        <div className="relative z-10 max-w-[36rem] lg:self-center lg:pt-10">
          <motion.h1
            id="hero-title"
            {...enter(0.05)}
            className="text-[clamp(2.85rem,6.6vw,5.4rem)] leading-[1.02] font-bold tracking-[-0.01em] text-lav-50"
          >
            Meet your new favorite&nbsp;AI.
          </motion.h1>
          <motion.p {...enter(0.18)} className="mt-6 max-w-[31rem] text-[1.1875rem] leading-relaxed text-muted sm:text-xl">
            Powerful AI, a little personality, and a whole lot of possibilities. All in one place. Free to get started.
          </motion.p>
          <motion.div {...enter(0.3)} className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button size="lg" onClick={() => launch("start")}>
              Get started — it&apos;s free
            </Button>
            <a href="#features" className={buttonClass({ variant: "secondary", size: "lg" })}>
              Explore MIMO
            </a>
          </motion.div>
          <motion.p {...enter(0.42)} className="mt-5 text-[0.9375rem] text-subtle">
            Free plan with fair-use limits. No credit card needed.
          </motion.p>
        </div>

        {/* Mimo on stage */}
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 90, damping: 16, delay: 0.25 }}
          className="relative mx-auto w-full max-w-[min(540px,88vw)] lg:mr-0 lg:self-end"
        >
          <svg aria-hidden viewBox="0 0 520 520" className="absolute inset-0 -z-0 h-full w-full overflow-visible">
            <ellipse
              cx={260}
              cy={300}
              rx={250}
              ry={78}
              transform="rotate(-12 260 300)"
              fill="none"
              stroke="#c2b2ff"
              strokeOpacity={0.22}
              strokeWidth={1.5}
              strokeDasharray="2 9"
              strokeLinecap="round"
            />
            {!reduce && (
              <g>
                <circle r={22} fill="#7fd4ff" opacity={0.14} />
                <circle r={11} fill="url(#moon)" />
                <animateMotion
                  dur="16s"
                  repeatCount="indefinite"
                  rotate="0"
                  path="M10 300 a250 78 0 1 0 500 0 a250 78 0 1 0 -500 0"
                  calcMode="linear"
                />
              </g>
            )}
            <defs>
              <radialGradient id="moon" cx="35%" cy="30%" r="70%">
                <stop offset="0" stopColor="#fff" />
                <stop offset="1" stopColor="#7fd4ff" />
              </radialGradient>
            </defs>
          </svg>

          <button
            type="button"
            onClick={() => setI((n) => (n + 1) % boops.length)}
            className="relative block w-full cursor-pointer rounded-[40px] focus-visible:outline-offset-8"
            aria-label="Boop Mimo to see another expression"
          >
            <Mimo expression={boop.e} className="relative mx-auto h-auto w-[86%]" label="" />
          </button>

          {/* Speech bubble */}
          <div className="pointer-events-none absolute top-[4%] left-[-2%] sm:left-[-6%]" aria-live="polite">
            <AnimatePresence mode="wait">
              <motion.p
                key={boop.line}
                initial={{ opacity: 0, y: 8, scale: 0.9, rotate: -4 }}
                animate={{ opacity: 1, y: 0, scale: 1, rotate: -3 }}
                exit={{ opacity: 0, y: -6, scale: 0.95 }}
                transition={{ duration: 0.28, ease }}
                className="relative max-w-[15rem] rounded-[22px] rounded-br-md bg-lav-50 px-4 py-2.5 font-display text-[1.0625rem] font-semibold leading-snug text-night-950 shadow-[0_16px_30px_-14px_rgb(0_0_0/0.7)]"
              >
                {boop.line}
              </motion.p>
            </AnimatePresence>
            <p className="mt-2 hidden pl-2 text-sm text-subtle sm:block">Tap Mimo to say hi</p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
