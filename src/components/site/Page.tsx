import { ViewTransition, type ReactNode } from "react";
import { Creature, type Mood } from "@/components/mascot/Creature";
import type { CreatureId } from "@/components/mascot/creatures";
import { Reveal } from "@/components/motion/Reveal";
import { Blob } from "./Shapes";

/**
 * Wraps a page so that navigating between pages fades and rises (see .page-* in globals.css).
 * It sits in each page, not the layout: layouts persist across navigations, so enter and exit never fire there.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page-in" exit="page-out" default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}

/** The header block of an inner page: eyebrow, title, intro and a crew member. */
export function PageHero({
  eyebrow,
  title,
  children,
  who = "mimo",
  mood = "happy",
  tint = "text-lav",
}: {
  eyebrow: string;
  title: ReactNode;
  children?: ReactNode;
  who?: CreatureId;
  mood?: Mood;
  tint?: string;
}) {
  return (
    <section className="relative overflow-hidden px-[max(5vw,16px)] pt-32 pb-14 sm:pt-40 sm:pb-20">
      <div className="mx-auto grid max-w-[1180px] items-center gap-8 md:grid-cols-[1fr_auto] md:gap-14">
        <div>
          <Reveal y={16}>
            <p className="inline-flex rounded-full bg-lime px-3.5 py-1.5 font-display text-[0.75rem] font-bold tracking-wide text-ink uppercase">
              {eyebrow}
            </p>
          </Reveal>
          <Reveal delay={0.06}>
            <h1 className="mt-5 max-w-[16ch] text-[clamp(2.4rem,6.4vw,4.6rem)] leading-[1.02] font-extrabold text-ink">{title}</h1>
          </Reveal>
          {children && (
            <Reveal delay={0.14}>
              <div className="mt-6 max-w-[38rem] text-lg text-ink-2 sm:text-xl">{children}</div>
            </Reveal>
          )}
        </div>
        <Reveal kind="pop" delay={0.2} className="relative mx-auto hidden w-[clamp(11rem,22vw,17rem)] md:block">
          <Blob variant={2} className={`absolute inset-0 h-full w-full ${tint}`} />
          <div className="animate-bob relative p-[14%]">
            <Creature id={who} mood={mood} track label="" className="h-auto w-full" />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
