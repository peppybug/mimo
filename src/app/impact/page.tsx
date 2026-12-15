import type { Metadata } from "next";
import Link from "next/link";
import { Creature } from "@/components/mascot/Creature";
import type { CreatureId } from "@/components/mascot/creatures";
import { Parallax, Reveal, Stagger, StaggerItem } from "@/components/motion/Reveal";
import { Peek } from "@/components/site/Family";
import { PageTransition } from "@/components/site/Page";
import { Blob, Squiggle } from "@/components/site/Shapes";
import { ButtonLink } from "@/components/ui/Button";
import { mailto } from "@/lib/site";

export const metadata: Metadata = {
  title: "MIMO Impact",
  description:
    "MIMO Impact is a new initiative to give back and create opportunities through technology, with two programmes in development: MIMO for Good and MIMO Grants.",
};

/**
 * MIMO Impact is new and neither programme is open. The page must never read as if it were: no application forms, no
 * amounts, no partners or recipients, no foundation. Previews are labelled, and every example is hypothetical.
 */

const forGoodWho = [
  "Non-profit organisations",
  "Charities and community groups",
  "Educational initiatives",
  "Organisations supporting disadvantaged communities",
  "Small organisations doing meaningful social work",
];
const forGoodHelp = ["Research", "Writing", "Administration", "Planning"];

const grantSupport: { title: string; text: string; who: CreatureId }[] = [
  { title: "Small grants", text: "Modest amounts to help a promising idea take its next step. Not large funding.", who: "lemon" },
  { title: "Mentorship", text: "Time with people who can help you think it through, plan and build.", who: "moon" },
  { title: "MIMO tools", text: "Access to MIMO's technology and tools to help with the work itself.", who: "mimo" },
];

const examples: { title: string; text: string; programme: "MIMO for Good" | "MIMO Grants"; who: CreatureId; tint: string }[] = [
  {
    title: "A student's learning project",
    text: "A student building something that helps classmates, or younger kids, learn in a new way.",
    programme: "MIMO Grants",
    who: "nib",
    tint: "bg-lav",
  },
  {
    title: "A tool for accessibility",
    text: "Someone making a tool that helps people with disabilities do everyday things more easily.",
    programme: "MIMO Grants",
    who: "puddle",
    tint: "bg-[#d5f5f0]",
  },
  {
    title: "Digital skills in the neighbourhood",
    text: "A community project teaching people the digital skills they need for work, school or staying in touch.",
    programme: "MIMO Grants",
    who: "boot",
    tint: "bg-[#dcfce7]",
  },
  {
    title: "A non-profit's tech idea",
    text: "A non-profit developing a technology initiative that makes its work reach further.",
    programme: "MIMO Grants",
    who: "scoop",
    tint: "bg-[#e0f2fe]",
  },
  {
    title: "A small charity's paperwork",
    text: "A charity run by volunteers, using MIMO for grant applications, reports and planning, so more time goes to people.",
    programme: "MIMO for Good",
    who: "bean",
    tint: "bg-[#ffe4f1]",
  },
  {
    title: "A community group's research",
    text: "A local group researching what their neighbourhood needs and writing it up clearly.",
    programme: "MIMO for Good",
    who: "drip",
    tint: "bg-[#ffe8d9]",
  },
];

const CREW: CreatureId[] = ["bean", "nib", "puddle", "boot", "mimo", "lemon", "scoop", "drip", "tofu"];

function Status({ children, dark = false }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-[14px] px-3 py-1 font-display text-[0.6875rem] leading-snug font-bold tracking-wide uppercase sm:rounded-full sm:whitespace-nowrap ${dark ? "bg-lime text-ink" : "bg-ink text-white"}`}
    >
      <span aria-hidden className={`size-1.5 shrink-0 rounded-full ${dark ? "bg-ink" : "bg-lime"} animate-pulse`} />
      {children}
    </span>
  );
}

export default function Impact() {
  return (
    <PageTransition>
      {/* 1 · Hero */}
      <section className="relative overflow-hidden px-[max(5vw,16px)] pt-32 pb-10 sm:pt-40">
        <div className="mx-auto max-w-[1180px]">
          <Reveal y={16} className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex rounded-full bg-lime px-3.5 py-1.5 font-display text-[0.75rem] font-bold tracking-wide text-ink uppercase">
              MIMO Impact
            </span>
            <span className="inline-flex rounded-full border-2 border-line px-3 py-1 font-display text-[0.6875rem] font-bold tracking-wide text-ink-2 uppercase">
              New initiative · Programmes in development
            </span>
          </Reveal>
          <Reveal delay={0.06}>
            <h1 className="mt-6 max-w-[17ch] text-[clamp(2.3rem,6vw,4.4rem)] leading-[1.04] font-extrabold text-ink">
              Technology should create{" "}
              <span className="relative inline-block">
                <span className="relative z-10">opportunities,</span>
                <span aria-hidden className="absolute inset-x-[-0.06em] bottom-[0.08em] z-0 h-[0.36em] rounded-full bg-lime" />
              </span>{" "}
              not just products.
            </h1>
          </Reveal>
          <Reveal delay={0.14}>
            <p className="mt-6 max-w-[40rem] text-lg text-ink-2 sm:text-xl">
              MIMO Impact is how we want to give back: by putting MIMO in the hands of people doing good work, and helping
              promising ideas get off the ground. We&apos;re starting with two small programmes.
            </p>
          </Reveal>
        </div>

        {/* The crew, together */}
        <Reveal kind="pop" delay={0.22} className="relative mx-auto mt-14 max-w-[1180px]">
          <div aria-hidden className="relative h-36 overflow-hidden rounded-[40px] bg-lav sm:h-44">
            <Squiggle className="absolute top-6 left-8 w-16 text-lav-3" />
            <Squiggle className="absolute top-10 right-10 w-12 rotate-180 text-lav-3" />
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-center gap-[clamp(0.25rem,1.6vw,1.25rem)] px-4">
              {CREW.map((id, i) => (
                <div
                  key={id}
                  className={`animate-bob ${i % 3 === 1 ? "hidden sm:block" : ""}`}
                  style={{ animationDelay: `${-i * 0.7}s`, marginBottom: `${-8 - (i % 2) * 6}px` }}
                >
                  <Creature
                    id={id}
                    mood={id === "mimo" ? "happy" : i % 2 ? "hi" : "happy"}
                    label=""
                    className={`w-auto ${id === "mimo" ? "h-[clamp(5.5rem,11vw,8.5rem)]" : "h-[clamp(3.6rem,7.5vw,6rem)]"}`}
                  />
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      {/* 2 · Why */}
      <section className="px-[max(5vw,16px)] py-20 sm:py-28">
        <div className="mx-auto grid max-w-[1180px] gap-10 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
          <Reveal>
            <p className="font-display text-[0.8125rem] font-bold tracking-wide text-purple-deep uppercase">Why MIMO Impact</p>
            <h2 className="mt-3 max-w-[16ch] text-[clamp(2rem,4.4vw,3.25rem)] leading-[1.05] font-extrabold">
              Intelligence shouldn&apos;t be a luxury.
            </h2>
          </Reveal>
          <Reveal delay={0.08} className="space-y-5 text-lg text-ink-2 lg:pt-10">
            <p>
              That&apos;s the idea MIMO is built on, and it&apos;s why MIMO Free is a complete plan, not a trial. But some of the
              people who could do the most with AI are the ones with the least time and money to spare: a volunteer-run
              charity, a teacher with a side project, a student with an idea nobody has funded yet.
            </p>
            <p>
              MIMO Impact is our way of going a step further for them. We&apos;re a small team, so we&apos;re starting small and
              honestly: two programmes, built carefully, that we can actually keep running.
            </p>
            <p className="rounded-[24px] border-2 border-line p-5 text-[0.9375rem]">
              <strong className="text-ink">To be clear:</strong> MIMO Impact is an initiative of the MIMO team. It isn&apos;t a
              separate foundation or charity, and neither programme is open yet.
            </p>
          </Reveal>
        </div>
      </section>

      {/* 3 · MIMO for Good */}
      <section id="for-good" className="scroll-mt-24 px-[max(5vw,16px)] pb-20 sm:pb-28">
        <div className="relative mx-auto max-w-[1180px] overflow-hidden rounded-[40px] bg-lav px-6 py-12 sm:px-12 sm:py-16">
          <Parallax speed={30} className="pointer-events-none absolute -right-24 -bottom-24 w-[46%] max-w-[24rem]">
            <Blob variant={1} className="h-auto w-full text-lav-2" />
          </Parallax>
          <div className="relative grid gap-12 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
            <div>
              <Reveal className="flex flex-wrap items-center gap-3">
                <span className="font-mono text-[0.875rem] font-semibold text-ink-3">Programme 01</span>
                <Status>Programme development in progress</Status>
              </Reveal>
              <Reveal delay={0.05}>
                <h2 className="mt-5 text-[clamp(2rem,4.4vw,3.25rem)] leading-[1.05] font-extrabold">MIMO for Good</h2>
                <p className="mt-4 max-w-[34rem] text-lg text-ink-2">
                  Selected organisations may receive complimentary access to MIMO Plus or Pro, to help with the work behind
                  the work.
                </p>
              </Reveal>
              <Reveal delay={0.1} className="mt-8">
                <p className="font-display text-[0.9375rem] font-bold">Who it&apos;s for</p>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {forGoodWho.map((w) => (
                    <li key={w} className="rounded-full bg-white px-4 py-2 text-[0.9375rem] font-semibold text-ink shadow-[0_8px_20px_-14px_rgb(32_22_51/0.45)]">
                      {w}
                    </li>
                  ))}
                </ul>
              </Reveal>
              <Reveal delay={0.14} className="mt-8">
                <p className="font-display text-[0.9375rem] font-bold">What it could help with</p>
                <p className="mt-2 text-ink-2">
                  {forGoodHelp.join(", ")} and the many other jobs that keep a small organisation going.
                </p>
              </Reveal>
              <Reveal delay={0.18} className="mt-8 rounded-[24px] bg-white p-5">
                <p className="font-display text-[0.9375rem] font-bold">How to apply</p>
                <p className="mt-1 text-ink-2">
                  Not yet. We&apos;ll publish how to apply, and how organisations are selected, when the programme is ready.
                  We aren&apos;t taking applications before then.
                </p>
              </Reveal>
            </div>

            {/* Preview of what a complimentary plan might look like */}
            <Reveal kind="pop" delay={0.12} className="relative self-center">
              <div aria-hidden className="relative mx-auto max-w-[26rem] rotate-[-3deg] rounded-[32px] bg-ink p-7 text-white shadow-[0_40px_80px_-40px_rgb(32_22_51/0.7)] sm:p-8">
                <div className="flex items-start justify-between gap-4">
                  <span className="font-display text-[1.6rem] font-black tracking-[-0.03em]">mimo</span>
                  <span className="rounded-full bg-lime px-3 py-1 font-display text-[0.75rem] font-bold text-ink uppercase">Plus</span>
                </div>
                <p className="mt-10 font-display text-[0.75rem] font-bold tracking-wide text-white/55 uppercase">Complimentary access for</p>
                <p className="mt-1 font-display text-[1.35rem] font-bold">Your organisation</p>
                <div className="mt-8 flex items-end justify-between">
                  <span className="font-display text-[0.875rem] font-bold text-lime">MIMO for Good</span>
                  <Creature id="bean" mood="happy" label="" className="-mb-2 h-14 w-auto" />
                </div>
              </div>
              <p className="mt-6 text-center font-display text-[0.75rem] font-bold tracking-wide text-ink-3 uppercase">
                Preview · not an offer
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 4 · MIMO Grants */}
      <section id="grants" className="scroll-mt-24 px-[max(5vw,16px)] pb-20 sm:pb-28">
        <div className="relative mx-auto max-w-[1180px] overflow-hidden rounded-[40px] bg-ink px-6 py-12 text-white sm:px-12 sm:py-16">
          <Parallax speed={40} className="pointer-events-none absolute -top-16 -left-20 w-[50%] max-w-[26rem]">
            <Blob variant={2} className="h-auto w-full text-white/[0.06]" />
          </Parallax>
          <div className="relative">
            <Reveal className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-[0.875rem] font-semibold text-white/60">Programme 02</span>
              <Status dark>Coming soon</Status>
            </Reveal>
            <div className="mt-5 grid gap-8 lg:grid-cols-[1fr_1fr] lg:gap-14">
              <Reveal delay={0.05}>
                <h2 className="text-[clamp(2rem,4.4vw,3.25rem)] leading-[1.05] font-extrabold">MIMO Grants</h2>
                <p className="mt-4 max-w-[34rem] text-lg text-white/75">
                  Helping people and organisations turn a promising idea into something that makes a positive difference.
                </p>
              </Reveal>
              <Reveal delay={0.1} className="text-white/75 lg:pt-3">
                <p>
                  We&apos;ll start small, with a handful of projects at a time. Amounts, criteria and timing will be shared when
                  the programme opens, and no grant is ever guaranteed.
                </p>
              </Reveal>
            </div>
            <p className="mt-12 font-display text-[0.9375rem] font-bold text-white">Support may include</p>
            <Stagger className="mt-12 grid gap-x-5 gap-y-14 sm:grid-cols-3" gap={0.09}>
              {grantSupport.map((g, i) => (
                <StaggerItem key={g.title} as="article" className="relative rounded-[28px] bg-white/[0.07] p-6 pt-8">
                  <Peek who={g.who} mood={i === 1 ? "thinking" : "happy"} tilt={i % 2 ? 6 : -6} className={i % 2 ? "left-6" : "right-6"} size="w-14 sm:w-16" />
                  <h3 className="mt-2 text-[1.15rem] font-bold">{g.title}</h3>
                  <p className="mt-1.5 text-white/70">{g.text}</p>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </div>
      </section>

      {/* 5 · Examples */}
      <section className="px-[max(5vw,16px)] pb-20 sm:pb-28">
        <div className="mx-auto max-w-[1180px]">
          <Reveal>
            <p className="font-display text-[0.8125rem] font-bold tracking-wide text-purple-deep uppercase">The kind of work we mean</p>
            <h2 className="mt-3 max-w-[20ch] text-[clamp(2rem,4.4vw,3.25rem)] leading-[1.05] font-extrabold">
              Ideas and organisations we&apos;d love to support
            </h2>
            <p className="mt-4 max-w-[40rem] text-lg text-ink-2">
              These are examples, not real recipients. Nobody has received support yet: the programmes haven&apos;t opened.
            </p>
          </Reveal>
          <Stagger className="mt-20 grid gap-x-5 gap-y-20 sm:grid-cols-2 lg:grid-cols-3" gap={0.07}>
            {examples.map((e, i) => (
              <StaggerItem key={e.title} as="article" className={`relative flex flex-col rounded-[32px] p-7 pt-9 ${e.tint}`}>
                <Peek who={e.who} mood={i % 2 ? "hi" : "happy"} tilt={i % 2 ? 6 : -6} className={i % 2 ? "left-7" : "right-7"} />
                <span
                  className={`mt-3 w-fit rounded-full px-2.5 py-0.5 font-display text-[0.6875rem] font-bold tracking-wide uppercase ${i % 2 ? "self-end" : ""} ${e.programme === "MIMO Grants" ? "bg-ink text-white" : "bg-white text-purple-deep"}`}
                >
                  {e.programme}
                </span>
                <h3 className="mt-3 text-[1.2rem] leading-tight font-bold">{e.title}</h3>
                <p className="mt-2 text-ink-2">{e.text}</p>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* 6 · Long-term vision */}
      <section className="px-[max(5vw,16px)] pb-28">
        <Reveal className="relative mx-auto max-w-[1180px] overflow-hidden rounded-[40px] bg-lime px-6 py-14 sm:px-14 sm:py-20">
          <div className="relative grid items-center gap-10 lg:grid-cols-[1.4fr_1fr]">
            <div>
              <p className="font-display text-[0.8125rem] font-bold tracking-wide text-ink uppercase">The long run</p>
              <h2 className="mt-3 max-w-[18ch] text-[clamp(2rem,4.4vw,3.25rem)] leading-[1.05] font-extrabold">
                Small today. Built to last.
              </h2>
              <p className="mt-5 max-w-[36rem] text-lg text-ink-2">
                We want MIMO Impact to grow as MIMO grows: more organisations, more ideas, and over time, more ways to help.
                We&apos;d rather do a little well, and keep doing it, than promise more than we can deliver.
              </p>
              <p className="mt-4 max-w-[36rem] text-ink-2">
                When a programme opens, we&apos;ll announce it on the <Link href="/changelog/" className="font-semibold text-ink underline decoration-2 underline-offset-4">changelog</Link>.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <ButtonLink href={mailto("MIMO Impact", "This isn't an application. I'd like to share an idea or ask a question:\n\n")} variant="ink">
                  Share an idea with us
                </ButtonLink>
                <ButtonLink href="/changelog/" variant="white">
                  Follow the changelog
                </ButtonLink>
              </div>
              <p className="mt-3 text-[0.875rem] text-ink-2">Emails aren&apos;t applications, but we read every one.</p>
            </div>
            <div aria-hidden className="relative mx-auto w-[min(70%,13rem)] lg:w-[min(100%,20rem)]">
              <Blob variant={3} className="absolute inset-0 h-full w-full text-white/50" />
              <div className="animate-bob relative flex items-end justify-center gap-1 p-[16%]">
                <Creature id="tofu" mood="happy" label="" className="h-auto w-[38%]" />
                <Creature id="mimo" mood="hi" label="" className="h-auto w-[50%]" />
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </PageTransition>
  );
}
