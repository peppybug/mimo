"use client";

import { Check } from "lucide-react";
import { Mimo } from "@/components/mascot/Mimo";
import { Button } from "@/components/ui/Button";
import { useLaunch } from "@/components/ui/LaunchDialog";

const included = [
  "Everyday conversations with MIMO",
  "Every one of Mimo's personalities",
  "Help with writing, ideas and plans",
  "No credit card to sign up",
];

export function FreeAI() {
  const launch = useLaunch();
  return (
    <section id="pricing" aria-labelledby="pricing-title" className="px-[max(5vw,16px)] pt-24 pb-28 sm:pt-32 sm:pb-36">
      <div className="mx-auto grid max-w-[1240px] items-center gap-16 lg:grid-cols-[1.15fr_1fr] lg:gap-24">
        <div>
          <h2 id="pricing-title" className="text-[clamp(2.25rem,4.6vw,3.5rem)] leading-[1.05] font-bold text-lav-50">
            Great AI shouldn&apos;t have a paywall.
          </h2>
          <p className="mt-6 max-w-[36rem] text-lg text-muted">
            The most helpful technology of our time shouldn&apos;t only be for people who can pay for another subscription.
            Students, curious minds, small businesses and anyone with a question deserve a great assistant too.
          </p>
          <p className="mt-4 max-w-[36rem] text-lg text-muted">
            That&apos;s why MIMO starts free. We keep it sustainable with fair-use limits rather than locking the good parts
            away, and our aim is for the free plan to stay genuinely useful as MIMO grows.
          </p>
        </div>

        <div className="relative mx-auto w-full max-w-[27rem] pt-[8rem]">
          {/* Mimo peeking over the card */}
          <div aria-hidden className="absolute top-0 left-1/2 h-[8.25rem] w-56 -translate-x-1/2 overflow-hidden">
            <Mimo expression="happy" track={false} shadow={false} className="absolute top-1 left-0 h-auto w-full" label="" />
          </div>
          <div className="relative rounded-[var(--radius-card)] border border-lav-300/30 bg-[linear-gradient(180deg,#151a46,#0d1130)] p-8 shadow-[0_40px_80px_-40px_rgb(0_0_0/0.9)] sm:p-10">
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="text-2xl font-bold text-lav-50">Free plan</h3>
              <p className="font-display text-lav-200">
                <span className="text-5xl font-bold">$0</span>
                <span className="ml-1 text-muted">to start</span>
              </p>
            </div>
            <ul className="mt-7 space-y-3.5">
              {included.map((t) => (
                <li key={t} className="flex gap-3 text-text">
                  <Check className="mt-1 size-[18px] shrink-0 text-ice-400" strokeWidth={2.5} aria-hidden />
                  {t}
                </li>
              ))}
            </ul>
            <Button size="lg" className="mt-9 w-full" onClick={() => launch("start")}>
              Get started — it&apos;s free
            </Button>
            <p className="mt-5 text-[0.9375rem] leading-relaxed text-subtle">
              Fair-use limits apply so the free plan stays fast for everyone. Paid options for heavy use may come later.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
