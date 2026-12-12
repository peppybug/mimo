"use client";

import { Mimo } from "@/components/mascot/Mimo";
import { Button } from "@/components/ui/Button";
import { useLaunch } from "@/components/ui/LaunchDialog";

export function FinalCta() {
  const launch = useLaunch();
  return (
    <section
      aria-labelledby="cta-title"
      className="relative isolate overflow-hidden bg-[linear-gradient(120deg,#ece6ff_0%,#c9bbff_40%,#a3acff_75%,#8f86ff_100%)] px-[max(5vw,16px)] text-night-950"
    >
      {/* A night-sky horizon for Mimo to stand on, echoing the hero */}
      <div
        aria-hidden
        className="absolute top-[calc(100%-84px)] left-1/2 -z-10 aspect-square w-[max(2400px,220vw)] -translate-x-1/2 rounded-full bg-[linear-gradient(180deg,#1b2154_0px,#05071a_120px)] shadow-[inset_0_3px_0_rgb(246_243_255/0.8),0_-10px_50px_rgb(90_68_222/0.35)] md:top-[calc(100%-104px)] md:left-[78%]"
      />
      <div className="mx-auto grid max-w-[1240px] items-end gap-10 pt-24 md:grid-cols-[1.3fr_1fr] md:pt-28">
        <div className="pb-4 md:pb-28">
          <h2 id="cta-title" className="max-w-[16ch] text-[clamp(2.4rem,5.4vw,4.25rem)] leading-[1.03] font-bold">
            Your next favorite conversation starts here.
          </h2>
          <p className="mt-5 max-w-[30rem] text-lg text-night-800">
            Bring a question, an idea or just a bit of curiosity. Mimo will take it from there.
          </p>
          <Button variant="ink" size="lg" className="mt-9" onClick={() => launch("start")}>
            Meet MIMO
          </Button>
        </div>
        <div className="relative justify-self-center pb-[58px] md:justify-self-end md:pr-[4%] md:pb-[72px]">
          <Mimo expression="hi" className="relative h-auto w-[min(360px,74vw)]" label="Mimo waving" />
        </div>
      </div>
    </section>
  );
}
