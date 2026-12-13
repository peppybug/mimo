import type { Metadata } from "next";
import { Sparkles } from "lucide-react";
import { Creature } from "@/components/mascot/Creature";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/Reveal";
import { PageHero, PageTransition } from "@/components/site/Page";
import { ButtonLink } from "@/components/ui/Button";
import { authConfigured } from "@/lib/supabase";
import { CHANGELOG, type Change } from "@/lib/changelog";
import type { CreatureId } from "@/components/mascot/creatures";

export const metadata: Metadata = {
  title: "Changelog",
  description: "Everything new and improved in MIMO, as it happens.",
};

const tagStyle: Record<Change["tag"], string> = {
  new: "bg-lime text-ink",
  improved: "bg-lav-2 text-purple-deep",
  fixed: "bg-[#ffe3e3] text-[#b42318]",
};

// A different family member signs off each release
const signers: CreatureId[] = ["bean", "puddle", "nib", "lemon", "drip", "scoop", "peanut", "wedge", "tofu"];

export default function Changelog() {
  return (
    <PageTransition>
      <PageHero eyebrow="Changelog" title="What's new in MIMO" who="flick" tint="text-[#fbe4fd]">
        <p>We build MIMO in small, steady steps. Here&apos;s everything we&apos;ve shipped so far, newest first.</p>
      </PageHero>

      <section className="px-[max(5vw,16px)] pb-28">
        <div className="mx-auto max-w-[1180px]">
          {/* Up next */}
          <Reveal className="mb-14 flex flex-col gap-5 rounded-[32px] bg-ink p-6 text-white sm:flex-row sm:items-center sm:p-8">
            <Creature id="mimo" mood="thinking" label="" className="h-20 w-auto shrink-0 self-start sm:self-center" />
            <div className="flex-1">
              <p className="font-display text-[0.75rem] font-bold tracking-wide text-lime uppercase">In the works</p>
              <p className="mt-1 text-xl font-semibold">{authConfigured ? "The MIMO chat app." : "The MIMO app and free accounts."}</p>
              <p className="mt-1 text-white/75">That&apos;s the big one. It will show up here the day it&apos;s ready.</p>
            </div>
            <ButtonLink href="/support/" variant="lime" className="self-start sm:self-center">
              Ask us anything
            </ButtonLink>
          </Reveal>

          <ol className="relative">
            {/* timeline rail */}
            <span aria-hidden className="absolute top-2 bottom-2 left-[7px] w-0.5 bg-line md:left-[calc(13rem+7px)]" />
            {CHANGELOG.map((r, i) => (
              <li key={r.title} className="relative grid gap-3 pb-14 pl-9 md:grid-cols-[13rem_1fr] md:gap-0 md:pl-0">
                <span
                  aria-hidden
                  className={`absolute top-1.5 left-0 size-4 rounded-full border-[3px] border-white ring-2 md:left-[13rem] ${i === 0 ? "bg-lime ring-lime/40" : "bg-purple ring-lav-3"}`}
                />
                <Reveal y={16} className="md:pt-0.5 md:pr-8">
                  <time dateTime={r.iso} className="font-display text-[0.8125rem] font-bold text-ink-3">
                    {r.date}
                  </time>
                  {i === 0 && (
                    <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-lime px-2 py-0.5 font-display text-[0.6875rem] font-bold md:mt-2 md:ml-0 md:flex md:w-fit">
                      <Sparkles className="size-3" aria-hidden /> Latest
                    </span>
                  )}
                  <Creature
                    id={signers[i % signers.length]}
                    mood={i === 0 ? "hi" : "happy"}
                    label=""
                    className="mt-5 hidden h-14 w-auto md:block"
                  />
                </Reveal>
                <div className="md:pl-10">
                  <Reveal y={20}>
                    <h2 className="text-[clamp(1.4rem,2.8vw,1.85rem)] leading-tight font-bold">{r.title}</h2>
                    <p className="mt-2 text-lg text-ink-2">{r.summary}</p>
                  </Reveal>
                  <Stagger as="ul" className="mt-5 space-y-2.5" gap={0.05}>
                    {r.changes.map((c) => (
                      <StaggerItem key={c.text} as="li" className="flex items-start gap-3">
                        <span
                          className={`mt-0.5 w-[4.75rem] shrink-0 rounded-full py-1 text-center font-display text-[0.6875rem] font-bold uppercase ${tagStyle[c.tag]}`}
                        >
                          {c.tag}
                        </span>
                        <span className="text-ink-2">{c.text}</span>
                      </StaggerItem>
                    ))}
                  </Stagger>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </PageTransition>
  );
}
