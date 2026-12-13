"use client";

import { Check } from "lucide-react";
import { Creature } from "@/components/mascot/Creature";
import { Button } from "@/components/ui/Button";
import { useLaunch } from "@/components/ui/LaunchDialog";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/Reveal";

const included = [
  "Everyday conversations with MIMO",
  "The whole crew: every personality",
  "Help with writing, ideas and plans",
  "No credit card to sign up",
];

export function FreeAI() {
  const launch = useLaunch();
  return (
    <section id="pricing" aria-labelledby="pricing-title" className="overflow-x-clip px-[max(5vw,16px)] pt-24 pb-28 sm:pt-32 sm:pb-36">
      <div className="mx-auto grid max-w-[1280px] items-center gap-16 lg:grid-cols-[1.15fr_1fr] lg:gap-20 xl:px-8">
        <Reveal>
          <h2 id="pricing-title" className="text-[clamp(2.25rem,5vw,3.75rem)] leading-[1.04] font-extrabold">
            Great AI shouldn&apos;t have a paywall.
          </h2>
          <p className="mt-6 max-w-[34rem] text-lg text-ink-2">
            The most helpful technology of our time shouldn&apos;t only be for people who can pay for another subscription.
            Students, curious minds, small businesses and anyone with a question deserve a great assistant too.
          </p>
          <p className="mt-4 max-w-[34rem] text-lg text-ink-2">
            That&apos;s why MIMO starts free. We keep it sustainable with fair-use limits rather than locking the good parts
            away, and our aim is for the free plan to stay genuinely useful as MIMO grows.
          </p>
        </Reveal>

        {/* Plan, with Mimo and Boot perched on the edge */}
        <Reveal y={50} delay={0.1} className="relative mx-auto w-full max-w-[28rem] pt-16">
          <div className="relative rounded-[40px] bg-lav p-8 sm:p-10">
            <div aria-hidden className="absolute right-2 bottom-full flex translate-y-[14%] items-end sm:-right-6">
              <Creature id="boot" mood="happy" track className="-mr-4 w-20 -rotate-6 sm:w-24" label="" />
              <Creature id="mimo" mood="happy" track className="w-28 rotate-6 sm:w-36" label="" />
            </div>
            <p className="font-display text-[0.875rem] font-bold text-purple-deep">Free plan</p>
            <p className="mt-3 flex items-baseline gap-2">
              <span className="text-[4.75rem] leading-none font-black tracking-[-0.04em]">$0</span>
              <span className="font-medium text-ink-2">to get started</span>
            </p>
            <Stagger as="ul" className="mt-8 space-y-3.5" gap={0.09}>
              {included.map((t) => (
                <StaggerItem as="li" key={t} className="flex items-start gap-3 font-medium">
                  <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-lime">
                    <Check className="size-3.5" strokeWidth={3.5} aria-hidden />
                  </span>
                  {t}
                </StaggerItem>
              ))}
            </Stagger>
            <Button size="lg" className="mt-9 w-full" onClick={() => launch("start")}>
              Get started — it&apos;s free
            </Button>
            <p className="mt-5 text-[0.9375rem] leading-relaxed text-ink-3">
              Fair-use limits apply so the free plan stays fast for everyone. Paid options for heavy use may come later.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
