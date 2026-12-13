import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Creature } from "@/components/mascot/Creature";
import type { CrewId } from "@/components/mascot/creatures";
import { Parallax, Reveal, Stagger, StaggerItem } from "@/components/motion/Reveal";
import { EVERYONE, FamilyRow } from "@/components/site/Family";
import { PageHero, PageTransition } from "@/components/site/Page";
import { Blob } from "@/components/site/Shapes";
import { ButtonLink } from "@/components/ui/Button";
import { CHANGELOG } from "@/lib/changelog";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description: "Why MIMO exists, who builds it and how we work: a free, friendly AI assistant made by the MIMO team.",
};

const values: { who: CrewId; title: string; text: string; tint: string }[] = [
  {
    who: "mimo",
    title: "Free to start, for real",
    text: "A great assistant shouldn't depend on another subscription. MIMO starts free, with fair-use limits instead of locked doors.",
    tint: "bg-lav",
  },
  {
    who: "flick",
    title: "Friendly by design",
    text: "AI can feel cold and a bit intimidating. The crew makes it feel like talking to a clever friend, without getting in the way of a good answer.",
    tint: "bg-[#fbe4fd]",
  },
  {
    who: "pebble",
    title: "Honest about AI",
    text: "AI gets things wrong sometimes. We say so plainly, and we design MIMO to help you check what matters.",
    tint: "bg-[#eef0f3]",
  },
  {
    who: "boot",
    title: "Private by default",
    text: "No ads, no tracking cookies and no selling data. We collect what we need to run MIMO and nothing more.",
    tint: "bg-[#dcfce7]",
  },
];

const how = [
  {
    title: "Made by hand",
    text: "We design the characters, write the code and test every detail ourselves. Nothing is rushed out of the door.",
  },
  {
    title: "Small steps, shipped often",
    text: "We release little improvements all the time instead of saving everything for one big launch.",
  },
  {
    title: "Shaped by feedback",
    text: "We read every message and suggestion, and they shape what we build next.",
  },
  {
    title: "Every change written down",
    text: "The changelog records what we ship and when, so you always know what's new.",
  },
];

export default function About() {
  const recent = CHANGELOG.slice(0, 4);
  return (
    <PageTransition>
      <PageHero eyebrow="About MIMO" title="AI for everyone, with a little personality." who="mimo">
        <p>
          MIMO is a free AI assistant built by {SITE.team}, a small independent team based in the European Union. We&apos;re
          making capable AI that feels welcoming, and that anyone can use.
        </p>
      </PageHero>

      {/* Mission */}
      <section className="px-[max(5vw,16px)] py-16 sm:py-24">
        <div className="relative mx-auto max-w-[1180px] overflow-hidden rounded-[40px] bg-ink px-6 py-14 text-white sm:px-14 sm:py-20">
          <Parallax speed={40} className="pointer-events-none absolute -top-10 -right-16 w-[50%] max-w-[26rem] opacity-90">
            <Blob variant={3} className="h-auto w-full text-white/[0.06]" />
          </Parallax>
          <Reveal>
            <p className="font-display text-[0.8125rem] font-bold tracking-wide text-lime uppercase">Our mission</p>
          </Reveal>
          <Reveal delay={0.08}>
            <p className="mt-5 max-w-[22ch] font-display text-[clamp(1.75rem,4.4vw,3.25rem)] leading-[1.1] font-bold tracking-[-0.02em]">
              Make the most helpful technology of our time feel friendly, and free to start.
            </p>
          </Reveal>
          <Reveal delay={0.16}>
            <p className="mt-8 max-w-[40rem] text-lg text-white/80">
              Most AI tools are a blinking cursor in an empty box. They&apos;re powerful, but they can feel cold, expensive and
              a little intimidating. We think students, curious minds, small businesses and anyone with a question deserve
              better. So we built MIMO around a crew of characters who make it easy to ask anything, and a free plan that
              stays genuinely useful.
            </p>
          </Reveal>
        </div>
      </section>

      {/* Values */}
      <section className="px-[max(5vw,16px)] pb-16 sm:pb-24">
        <div className="mx-auto max-w-[1180px]">
          <Reveal>
            <h2 className="text-[clamp(2rem,4.4vw,3.25rem)] leading-[1.05] font-extrabold">What we believe</h2>
          </Reveal>
          <Stagger className="mt-10 grid gap-5 sm:grid-cols-2" gap={0.1}>
            {values.map((v) => (
              <StaggerItem key={v.title} as="article" className={`group flex flex-col gap-4 rounded-[32px] p-6 min-[480px]:flex-row min-[480px]:gap-5 sm:p-8 ${v.tint}`}>
                <Creature
                  id={v.who}
                  mood="happy"
                  label=""
                  className="h-20 w-auto shrink-0 transition-transform duration-500 ease-[var(--ease-spring)] group-hover:-translate-y-1.5 group-hover:-rotate-6 sm:h-24"
                />
                <div>
                  <h3 className="text-[1.25rem] leading-tight font-bold">{v.title}</h3>
                  <p className="mt-2 text-ink-2">{v.text}</p>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* Who */}
      <section className="bg-lav px-[max(5vw,16px)] py-20 sm:py-28">
        <div className="mx-auto grid max-w-[1180px] items-center gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
          <Reveal kind="pop" className="relative mx-auto w-full max-w-[26rem]">
            <Blob variant={1} className="absolute inset-0 h-full w-full text-white" />
            <div className="relative flex items-end justify-center gap-1 px-[10%] pt-[18%] pb-[12%]">
              {(["pebble", "mimo", "flick"] as CrewId[]).map((id, n) => (
                <div key={id} className={n === 1 ? "w-[42%]" : "w-[28%]"} style={{ rotate: `${[-8, 0, 8][n]}deg` }}>
                  <div className="animate-bob" style={{ animationDelay: `${-n * 1.4}s` }}>
                    <Creature id={id} mood="happy" track label="" className="h-auto w-full" />
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
          <div>
            <Reveal>
              <p className="font-display text-[0.8125rem] font-bold tracking-wide text-purple-deep uppercase">Who&apos;s behind MIMO</p>
              <h2 className="mt-3 text-[clamp(2rem,4.4vw,3.25rem)] leading-[1.05] font-extrabold">A small team with a big soft spot for good tools.</h2>
            </Reveal>
            <Reveal delay={0.08}>
              <p className="mt-6 text-lg text-ink-2">
                MIMO was founded and is built by {SITE.team}: a small, independent team in the EU. There&apos;s no big corporation behind us. We design the characters, write the code and answer the support
                emails ourselves.
              </p>
              <p className="mt-4 text-lg text-ink-2">
                And then there&apos;s the crew. Mimo, Pebble, Flick, Moon and Boot started as sketches and became the faces of
                MIMO. They&apos;ll be with you in every chat, and their nine cousins drop by whenever they can.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* The whole family */}
      <section className="px-[max(5vw,16px)] pt-20 sm:pt-28">
        <div className="mx-auto max-w-[1180px] text-center">
          <Reveal>
            <p className="font-display text-[0.8125rem] font-bold tracking-wide text-purple-deep uppercase">The whole family</p>
            <h2 className="mx-auto mt-3 max-w-[20ch] text-[clamp(2rem,4.4vw,3.25rem)] leading-[1.05] font-extrabold">
              Fourteen characters, one MIMO.
            </h2>
          </Reveal>
          <Reveal delay={0.1} className="mt-12">
            <FamilyRow ids={EVERYONE} />
          </Reveal>
          <Reveal delay={0.16}>
            <Link
              href="/life/"
              className="mt-10 inline-flex min-h-11 items-center gap-1.5 font-display text-[0.875rem] font-semibold text-purple-deep underline decoration-2 underline-offset-4 hover:text-ink"
            >
              Step into MIMO Life <ArrowRight className="size-4" strokeWidth={2.5} aria-hidden />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* How we build */}
      <section className="px-[max(5vw,16px)] py-20 sm:py-28">
        <div className="mx-auto grid max-w-[1180px] gap-14 lg:grid-cols-[1fr_1fr] lg:gap-20">
          <div>
            <Reveal>
              <p className="font-display text-[0.8125rem] font-bold tracking-wide text-purple-deep uppercase">How MIMO is made</p>
              <h2 className="mt-3 text-[clamp(2rem,4.4vw,3.25rem)] leading-[1.05] font-extrabold">Actively developed, one step at a time.</h2>
            </Reveal>
            <Stagger as="ol" className="mt-10 space-y-6" gap={0.1}>
              {how.map((h, i) => (
                <StaggerItem key={h.title} as="li" className="flex gap-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-lime font-display text-[0.875rem] font-bold">{i + 1}</span>
                  <div>
                    <h3 className="text-[1.15rem] font-bold">{h.title}</h3>
                    <p className="mt-1 text-ink-2">{h.text}</p>
                  </div>
                </StaggerItem>
              ))}
            </Stagger>
            <Reveal className="mt-10 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/changelog/" variant="ink">
                Read the changelog
              </ButtonLink>
              <ButtonLink href="/support/" variant="outline">
                Send us feedback
              </ButtonLink>
            </Reveal>
          </div>

          {/* Recent progress, straight from the changelog */}
          <Reveal className="self-start rounded-[36px] border-2 border-line p-6 sm:p-8" delay={0.1}>
            <p className="font-display text-[0.8125rem] font-bold tracking-wide text-ink-3 uppercase">Recently shipped</p>
            <ol className="mt-6 space-y-6">
              {recent.map((r, i) => (
                <li key={r.title} className="relative pl-7">
                  <span aria-hidden className={`absolute top-1.5 left-0 size-3 rounded-full ${i === 0 ? "bg-lime" : "bg-purple"}`} />
                  <time dateTime={r.iso} className="font-display text-[0.75rem] font-bold text-ink-3">
                    {r.date}
                  </time>
                  <p className="mt-0.5 font-bold">{r.title}</p>
                  <p className="mt-0.5 text-[0.9375rem] text-ink-2">{r.summary}</p>
                </li>
              ))}
            </ol>
            <Link
              href="/changelog/"
              className="mt-7 inline-flex min-h-11 items-center gap-1.5 font-display text-[0.875rem] font-semibold text-purple-deep underline decoration-2 underline-offset-4 hover:text-ink"
            >
              See the full changelog <ArrowRight className="size-4" strokeWidth={2.5} aria-hidden />
            </Link>
          </Reveal>
        </div>
      </section>
    </PageTransition>
  );
}
