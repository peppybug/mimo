"use client";

import { useState } from "react";
import { Mimo, type Expression } from "@/components/mascot/Mimo";
import { Button } from "@/components/ui/Button";
import { useLaunch } from "@/components/ui/LaunchDialog";
import { Blob, Squiggle } from "./Shapes";

export function FinalCta() {
  const launch = useLaunch();
  // Mimo gets excited when you hover the button
  const [e, setE] = useState<Expression>("hi");

  return (
    <section aria-labelledby="cta-title" className="px-[max(4vw,12px)] pb-6">
      <div className="relative isolate mx-auto max-w-[1400px] overflow-hidden rounded-[48px] bg-purple-strong px-[max(5vw,20px)] pt-20 sm:pt-24">
        <Blob variant={3} className="absolute -right-[10%] -bottom-[30%] -z-10 h-[110%] w-auto text-purple-deep" />
        <Squiggle className="animate-bob absolute top-[12%] right-[38%] hidden w-20 text-lime [--r:10deg] md:block" />

        <div className="mx-auto grid max-w-[1180px] items-end gap-8 md:grid-cols-[1.25fr_1fr]">
          <div className="pb-6 md:pb-24">
            <h2 id="cta-title" className="max-w-[14ch] text-[clamp(2.4rem,5.6vw,4.5rem)] leading-[1.03] font-extrabold text-white">
              Your next favorite conversation starts here.
            </h2>
            <p className="mt-6 max-w-[28rem] text-lg text-white">
              Bring a question, an idea or just a bit of curiosity. Mimo will take it from there.
            </p>
            <Button
              size="lg"
              className="mt-10"
              onClick={() => launch("start")}
              onMouseEnter={() => setE("happy")}
              onMouseLeave={() => setE("hi")}
              onFocus={() => setE("happy")}
              onBlur={() => setE("hi")}
            >
              Meet MIMO
            </Button>
          </div>
          <div className="relative -mb-[8%] justify-self-center md:justify-self-end">
            <Mimo expression={e} shadow={false} label="Mimo waving" className="h-auto w-[min(400px,72vw)]" />
          </div>
        </div>
      </div>
    </section>
  );
}
