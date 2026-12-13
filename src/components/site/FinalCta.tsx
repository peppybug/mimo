"use client";

import { useState } from "react";
import { Creature, type Mood } from "@/components/mascot/Creature";
import type { CrewId } from "@/components/mascot/creatures";
import { Button } from "@/components/ui/Button";
import { useLaunch } from "@/components/ui/LaunchDialog";
import { Blob, Squiggle } from "./Shapes";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/Reveal";

export function FinalCta() {
  const launch = useLaunch();
  // The crew gets excited when you hover the button
  const [e, setE] = useState<Mood>("hi");
  const crew: { id: CrewId; cls: string }[] = [
    { id: "pebble", cls: "w-[28%] -mr-[3%] rotate-[-6deg]" },
    { id: "mimo", cls: "w-[44%] z-10" },
    { id: "flick", cls: "w-[28%] -ml-[2%] rotate-[6deg]" },
  ];

  return (
    <section aria-labelledby="cta-title" className="px-[max(4vw,12px)] pb-6">
      <div className="relative isolate mx-auto max-w-[1400px] overflow-hidden rounded-[48px] bg-lime px-[max(5vw,20px)] pt-20 sm:pt-24">
        <Blob variant={3} className="absolute -right-[10%] -bottom-[30%] -z-10 h-[110%] w-auto text-[#b6ef00]" />
        <Squiggle className="animate-bob absolute top-[12%] right-[38%] hidden w-20 text-purple-strong [--r:10deg] md:block" />

        <div className="mx-auto grid max-w-[1180px] items-end gap-8 md:grid-cols-[1.25fr_1fr]">
          <Reveal className="pb-6 md:pb-24">
            <h2 id="cta-title" className="max-w-[14ch] text-[clamp(1.85rem,8.2vw,4.5rem)] sm:text-[clamp(2.4rem,5.6vw,4.5rem)] leading-[1.03] font-extrabold text-ink">
              Your next favorite conversation starts here.
            </h2>
            <p className="mt-6 max-w-[28rem] text-lg text-ink">
              Bring a question, an idea or just a bit of curiosity. The crew will take it from there.
            </p>
            <Button
              size="lg"
              variant="ink"
              className="mt-10"
              onClick={() => launch("start")}
              onMouseEnter={() => setE("happy")}
              onMouseLeave={() => setE("hi")}
              onFocus={() => setE("happy")}
              onBlur={() => setE("hi")}
            >
              Meet MIMO
            </Button>
          </Reveal>
          <Stagger gap={0.12} aria-hidden className="relative flex w-[min(580px,88vw)] translate-y-[3%] items-end justify-center justify-self-center md:justify-self-end">
            {crew.map((c) => (
              <StaggerItem key={c.id} kind="pop" className={`relative translate-y-[14%] ${c.cls}`}>
                <Creature id={c.id} mood={e} track label="" className="h-auto w-full" />
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </div>
    </section>
  );
}
