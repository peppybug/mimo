import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { Creature } from "@/components/mascot/Creature";
import type { CreatureId } from "@/components/mascot/creatures";
import { Parallax, Reveal, Stagger, StaggerItem } from "@/components/motion/Reveal";
import { Faq, type QA } from "@/components/site/Faq";
import { Peek } from "@/components/site/Family";
import { LaunchButton } from "@/components/site/LaunchButton";
import { PageHero, PageTransition } from "@/components/site/Page";
import { Blob } from "@/components/site/Shapes";

export const metadata: Metadata = {
  title: "Pricing",
  description: "MIMO Free gives everyone a complete AI experience. MIMO Plus and MIMO Pro add more capacity for people who need it.",
};

type Plan = {
  name: string;
  price: string;
  per?: string;
  tagline: string;
  features: string[];
  who: CreatureId;
  card: string;
  check: string;
  muted: string;
  cta: string;
  kind: "start" | "plus" | "pro";
  variant: "lime" | "ink" | "outline" | "white";
};

const plans: Plan[] = [
  {
    name: "MIMO Free",
    price: "€0",
    tagline: "A complete AI experience for everyone.",
    features: [
      "Powerful everyday AI",
      "Access to capable models, including selected advanced models",
      "Personal memory and personalization",
      "Coding and website creation",
      "Web search and research",
      "Basic voice conversations",
      "Image and file capabilities",
      "MIMO personalities",
      "MIMO Labs access",
    ],
    who: "mimo",
    card: "bg-lav",
    check: "bg-lime text-ink",
    muted: "text-ink-2",
    cta: "Start for free",
    kind: "start",
    variant: "ink",
  },
  {
    name: "MIMO Plus",
    price: "€7.99",
    per: "/month",
    tagline: "More freedom to do more.",
    features: [
      "Everything in Free",
      "Higher usage allowances",
      "More advanced research capacity",
      "Multi-step agent workflows",
      "Advanced coding workflows",
      "Larger project and file limits",
      "More voice usage",
      "Expanded memory capacity",
      "More image generation",
    ],
    who: "bean",
    card: "border-2 border-line bg-white",
    check: "bg-lav-2 text-purple-deep",
    muted: "text-ink-2",
    cta: "Get Plus",
    kind: "plus",
    variant: "lime",
  },
  {
    name: "MIMO Pro",
    price: "€17.99",
    per: "/month",
    tagline: "Maximum capacity for demanding users.",
    features: [
      "Everything in Plus",
      "Substantially higher usage allowances",
      "Larger context and project limits",
      "More extensive agent workflows",
      "More voice and image generation",
      "Advanced research capacity",
      "Early testing opportunities for selected major updates",
      "Higher experimental feature limits",
    ],
    who: "tofu",
    card: "bg-ink text-white",
    check: "bg-lime text-ink",
    muted: "text-white/75",
    cta: "Get Pro",
    kind: "pro",
    variant: "white",
  },
];

const faq: QA[] = [
  {
    q: "Is MIMO Free a trial?",
    a: (
      <p>
        No. MIMO Free isn&apos;t a trial and it doesn&apos;t run out. It&apos;s a complete plan on its own, with memory,
        research, voice, images, the personalities and MIMO Labs included.
      </p>
    ),
  },
  {
    q: "Why are there paid plans at all?",
    a: (
      <p>
        Running AI costs real money. Plus and Pro are for people who use MIMO heavily and need more capacity. They help keep
        MIMO Free generous for everyone else. The best parts of MIMO aren&apos;t locked behind them.
      </p>
    ),
  },
  {
    q: "What do “usage allowances” mean?",
    a: (
      <p>
        Every plan has fair-use limits on things like messages, research, voice and image generation, so MIMO stays fast
        for everyone. Paid plans raise those limits. We&apos;ll publish the exact numbers before MIMO opens.
      </p>
    ),
  },
  {
    q: "Is MIMO Labs included?",
    a: (
      <p>
        Yes, on every plan, including Free. Pro members get higher limits on experimental features.{" "}
        <Link href="/labs/">See what&apos;s in MIMO Labs</Link>.
      </p>
    ),
  },
  {
    q: "Can I buy a plan today?",
    a: (
      <p>
        Not yet. MIMO hasn&apos;t launched, so there&apos;s nothing to pay for. Plans and prices may still change before
        launch. When they do, we&apos;ll update this page and note it in the <Link href="/changelog/">changelog</Link>.
      </p>
    ),
  },
];

export default function Pricing() {
  return (
    <PageTransition>
      <PageHero eyebrow="Pricing" title="Powerful AI. Free for everyone." who="lemon" tint="text-[#fff3c4]">
        <p>
          MIMO Free is a complete AI experience, not a demo. Plus and Pro are there if you ever need more room.
        </p>
      </PageHero>

      {/* Plans */}
      <section aria-label="Plans" className="px-[max(5vw,16px)] pb-20 sm:pb-28">
        <Stagger className="mx-auto grid max-w-[1180px] gap-x-5 gap-y-20 pt-12 lg:grid-cols-3" gap={0.1}>
          {plans.map((p, i) => (
            <StaggerItem key={p.name} as="article" className={`relative flex flex-col rounded-[36px] p-7 sm:p-9 ${p.card}`}>
              <Peek who={p.who} mood={i === 2 ? "hi" : "happy"} tilt={[-6, 5, -4][i]} className={i === 1 ? "left-8" : "right-8"} />
              <h2 className="font-display text-[1.15rem] font-bold">{p.name}</h2>
              <p className={`mt-1 ${p.muted}`}>{p.tagline}</p>
              <p className="mt-6 flex items-baseline gap-1.5">
                <span className="text-[3.5rem] leading-none font-black tracking-[-0.04em]">{p.price}</span>
                {p.per && <span className={`font-medium ${p.muted}`}>{p.per}</span>}
              </p>
              <LaunchButton kind={p.kind} variant={p.variant} size="lg" className="mt-7 w-full">
                {p.cta}
              </LaunchButton>
              <ul className="mt-8 space-y-3">
                {p.features.map((f, n) => (
                  <li key={f} className={`flex items-start gap-3 ${n === 0 && i > 0 ? "font-bold" : "font-medium"}`}>
                    <span className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full ${p.check}`}>
                      <Check className="size-3.5" strokeWidth={3.5} aria-hidden />
                    </span>
                    {f}
                  </li>
                ))}
              </ul>
            </StaggerItem>
          ))}
        </Stagger>
        <Reveal>
          <p className="mx-auto mt-10 max-w-[44rem] text-center text-[0.9375rem] text-ink-3">
            Prices in euros. MIMO hasn&apos;t launched yet, so nothing can be bought today, and plans and prices may change
            before launch. Fair-use limits apply on every plan.
          </p>
        </Reveal>
      </section>

      {/* The principle */}
      <section className="px-[max(5vw,16px)] pb-20 sm:pb-28">
        <div className="relative mx-auto max-w-[1180px] overflow-hidden rounded-[40px] bg-ink px-6 py-14 text-white sm:px-14 sm:py-20">
          <Parallax speed={40} className="pointer-events-none absolute -right-20 -bottom-24 w-[55%] max-w-[28rem]">
            <Blob variant={1} className="h-auto w-full text-white/[0.06]" />
          </Parallax>
          <Reveal>
            <p className="font-display text-[0.8125rem] font-bold tracking-wide text-lime uppercase">Our principle</p>
          </Reveal>
          <blockquote className="relative">
            <Reveal delay={0.08}>
              <p className="mt-5 max-w-[16ch] font-display text-[clamp(2.1rem,5.6vw,4.25rem)] leading-[1.02] font-extrabold tracking-[-0.02em]">
                Intelligence shouldn&apos;t be a luxury.
              </p>
            </Reveal>
            <Reveal delay={0.16}>
              <div className="mt-8 max-w-[42rem] space-y-4 text-lg text-white/80 sm:text-xl">
                <p>MIMO believes everyone deserves access to powerful AI.</p>
                <p>
                  We keep the essentials free, make personalization part of the experience, and give everyone room to
                  explore.
                </p>
                <p>
                  Paid plans exist for people who need more capacity, not because the best parts of AI should be reserved
                  for those who can afford them.
                </p>
              </div>
            </Reveal>
          </blockquote>
          <Reveal delay={0.22} className="relative mt-12 flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
            <p className="font-display font-bold text-lime">— MIMO brand principle</p>
            <div aria-hidden className="flex items-end gap-1">
              {(["puddle", "lemon", "mimo", "flick", "nib"] as CreatureId[]).map((id, n) => (
                <div key={id} className="animate-bob" style={{ animationDelay: `${-n * 0.9}s` }}>
                  <Creature id={id} mood="happy" label="" className={`w-auto ${n === 2 ? "h-20 sm:h-24" : "h-12 sm:h-16"}`} />
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Labs on every plan */}
      <section className="px-[max(5vw,16px)] pb-20 sm:pb-28">
        <Reveal className="relative mx-auto flex max-w-[1180px] flex-col gap-6 rounded-[36px] bg-[#e0f2fe] p-7 sm:flex-row sm:items-center sm:p-10">
          <Peek who="scoop" mood="thinking" tilt={-8} className="left-8 sm:left-auto sm:right-10" />
          <div className="flex-1">
            <p className="font-display text-[0.8125rem] font-bold tracking-wide text-[#0369a1] uppercase">On every plan</p>
            <p className="mt-2 text-[clamp(1.5rem,3vw,2rem)] leading-tight font-extrabold">MIMO Labs is free for everyone.</p>
            <p className="mt-2 max-w-[36rem] text-ink-2">
              Try new personalities, voice experiments and early features, whether you pay or not.
            </p>
          </div>
          <Link
            href="/labs/"
            className="inline-flex min-h-11 items-center gap-1.5 self-start font-display text-[0.9375rem] font-semibold text-ink underline decoration-2 underline-offset-4 hover:text-purple-deep sm:self-center"
          >
            Visit MIMO Labs <ArrowRight className="size-4" strokeWidth={2.5} aria-hidden />
          </Link>
        </Reveal>
      </section>

      {/* Questions */}
      <section className="px-[max(5vw,16px)] pb-28">
        <div className="mx-auto grid max-w-[1180px] gap-10 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
          <Reveal>
            <h2 className="text-[clamp(2rem,4.4vw,3rem)] leading-[1.05] font-extrabold">Questions about plans</h2>
            <p className="mt-4 text-lg text-ink-2">
              Something else? <Link href="/support/" className="font-semibold text-purple-deep underline decoration-2 underline-offset-4">Ask us</Link>.
            </p>
            <Creature id="peanut" mood="thinking" label="" className="mt-8 hidden h-24 w-auto lg:block" />
          </Reveal>
          <Reveal delay={0.08}>
            <Faq items={faq} />
          </Reveal>
        </div>
      </section>
    </PageTransition>
  );
}
