import type { Metadata } from "next";
import { Creature } from "@/components/mascot/Creature";
import type { CreatureId } from "@/components/mascot/creatures";
import {
  Parallax,
  Reveal,
  Stagger,
  StaggerItem,
} from "@/components/motion/Reveal";
import { EVERYONE, FamilyRow, Peek } from "@/components/site/Family";
import { PageHero, PageTransition } from "@/components/site/Page";
import { Blob, Squiggle } from "@/components/site/Shapes";
import { ButtonLink } from "@/components/ui/Button";
import { CHANGELOG } from "@/lib/changelog";
import { mailto } from "@/lib/site";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const metadata: Metadata = {
  title: "MIMO Life",
  description:
    "The people, culture, ambitions and journey behind MIMO. We're building something bigger.",
};

const culture: { word: string; text: string; who: CreatureId; tint: string }[] =
  [
    {
      word: "Create",
      text: "Make things people love to use, down to the smallest detail.",
      who: "drip",
      tint: "bg-[#ffe8d9]",
    },
    {
      word: "Learn",
      text: "Ask questions, read the feedback, get a little better every week.",
      who: "nib",
      tint: "bg-lav",
    },
    {
      word: "Experiment",
      text: "Try the odd idea. Some of the best ones start out looking silly.",
      who: "scoop",
      tint: "bg-[#e0f2fe]",
    },
    {
      word: "Make it matter",
      text: "Build things that are actually useful in someone's day.",
      who: "wedge",
      tint: "bg-[#f4ffd1]",
    },
  ];

const dreams: { title: string; text: string; who: CreatureId }[] = [
  {
    title: "Our own team",
    text: "Talented people who create, learn and experiment together, and make things that matter.",
    who: "bean",
  },
  {
    title: "Our own workspace",
    text: "A real home for MIMO: a place to sketch, build, test and celebrate when something ships.",
    who: "tofu",
  },
  {
    title: "A community",
    text: "People who believe in what we're building, and help shape where MIMO goes next.",
    who: "puddle",
  },
];

// The journey, oldest first, straight from the changelog
const pathCrew: CreatureId[] = [
  "peanut",
  "lemon",
  "pebble",
  "flick",
  "moon",
  "mimo",
  "boot",
  "drip",
];

export default function Life() {
  const journey = [...CHANGELOG].reverse();
  return (
    <PageTransition>
      <PageHero
        eyebrow="MIMO Life"
        title="We're building something bigger."
        who="drip"
        mood="hi"
        tint="text-[#ffe8d9]"
      >
        <p>
          The people, culture, ambitions and journey behind MIMO. Come and see
          the world behind the brand.
        </p>
      </PageHero>

      {/* The idea */}
      <section className="px-[max(5vw,16px)] pb-20 sm:pb-28">
        <div className="mx-auto grid max-w-[1180px] gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
          <Reveal>
            <p className="font-display text-[0.8125rem] font-bold tracking-wide text-purple-deep uppercase">
              Where it started
            </p>
            <Squiggle className="mt-4 w-16 text-lime" />
          </Reveal>
          <div className="space-y-6 font-display text-[clamp(1.35rem,2.6vw,2rem)] leading-[1.25] font-bold tracking-[-0.01em]">
            <Reveal delay={0.05}>
              <p>
                MIMO started with a simple idea: make AI more{" "}
                <span className="rounded-lg bg-lime px-1.5">
                  accessible, personal and enjoyable
                </span>{" "}
                to use.
              </p>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="text-ink-2">
                But the ambition doesn&apos;t stop at an app.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Meet the team */}
      <section
        aria-labelledby="team-title"
        className="px-[max(5vw,16px)] pb-20 sm:pb-28"
      >
        <div className="mx-auto grid max-w-[1180px] items-center gap-12 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-20">
          <Reveal className="mx-auto w-full max-w-[380px] pt-12 md:mx-0">
            <div className="relative">
              <Peek who="mimo" mood="hi" tilt={-6} className="right-8" />
              <div className="overflow-hidden rounded-[36px] bg-lav">
                {/* eslint-disable-next-line @next/next/no-img-element -- static export: no image optimisation server */}
                <img
                  src={`${BASE}/team/olivier-janssen.jpg`}
                  alt="Olivier Janssen, founder of MIMO"
                  width={520}
                  height={693}
                  loading="lazy"
                  className="aspect-[3/4] h-auto w-full object-cover"
                />
              </div>
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            <p className="font-display text-[0.8125rem] font-bold tracking-wide text-purple-deep uppercase">
              Meet the team
            </p>
            <h2
              id="team-title"
              className="mt-3 max-w-[18ch] text-[clamp(2rem,4.4vw,3.25rem)] leading-[1.05] font-extrabold"
            >
              The people behind MIMO.
            </h2>
            <p className="mt-8 flex flex-wrap items-center gap-3">
              <span className="font-display text-[1.5rem] leading-tight font-extrabold">
                Olivier Janssen
              </span>
              <span className="rounded-full bg-lime px-3 py-1 font-display text-[0.75rem] font-bold tracking-wide uppercase">
                Founder
              </span>
            </p>
            <blockquote className="mt-5 max-w-[36rem] space-y-4 text-lg text-ink-2">
              <p>
                &ldquo;I started MIMO because AI should feel like something made
                for you, not something you have to figure out. My mission is to
                build an assistant anyone can use: one that&apos;s honest about
                what it can do, treats your data with care, and is a pleasure to
                open every day.&rdquo;
              </p>
            </blockquote>
          </Reveal>
        </div>
      </section>

      {/* The dream */}
      <section className="bg-lav px-[max(5vw,16px)] py-20 sm:py-28">
        <div className="mx-auto max-w-[1180px]">
          <Reveal>
            <p className="font-display text-[0.8125rem] font-bold tracking-wide text-purple-deep uppercase">
              What we dream of
            </p>
            <h2 className="mt-3 max-w-[22ch] text-[clamp(2rem,4.4vw,3.25rem)] leading-[1.05] font-extrabold">
              A company where talented people make things that matter.
            </h2>
            <p className="mt-5 max-w-[40rem] text-lg text-ink-2">
              One day, we hope to have our own team, our own workspace and a
              community of people who believe in what we&apos;re building.
              We&apos;re not there yet. That&apos;s the point of dreaming.
            </p>
          </Reveal>
          <Stagger
            className="mt-20 grid gap-x-5 gap-y-20 md:grid-cols-3"
            gap={0.1}
          >
            {dreams.map((d, i) => (
              <StaggerItem
                key={d.title}
                as="article"
                className="relative rounded-[32px] bg-white p-7 pt-9"
              >
                <Peek
                  who={d.who}
                  mood={i === 1 ? "hi" : "happy"}
                  tilt={[-6, 4, -3][i]}
                  className={i === 1 ? "left-7" : "right-7"}
                />
                <span className="inline-flex rounded-full bg-lav-2 px-3 py-1 font-display text-[0.6875rem] font-bold tracking-wide text-purple-deep uppercase">
                  Someday
                </span>
                <h3 className="mt-4 text-[1.35rem] leading-tight font-bold">
                  {d.title}
                </h3>
                <p className="mt-2 text-ink-2">{d.text}</p>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* Culture */}
      <section className="px-[max(5vw,16px)] py-20 sm:py-28">
        <div className="mx-auto max-w-[1180px]">
          <Reveal>
            <p className="font-display text-[0.8125rem] font-bold tracking-wide text-purple-deep uppercase">
              How we want to work
            </p>
            <h2 className="mt-3 text-[clamp(2rem,4.4vw,3.25rem)] leading-[1.05] font-extrabold">
              Our culture, in four words.
            </h2>
          </Reveal>
          <Stagger
            className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
            gap={0.08}
          >
            {culture.map((c) => (
              <StaggerItem
                key={c.word}
                as="article"
                className={`group flex flex-col rounded-[32px] p-6 ${c.tint}`}
              >
                <Creature
                  id={c.who}
                  mood="happy"
                  label=""
                  className="h-16 w-auto self-start transition-transform duration-500 ease-[var(--ease-spring)] group-hover:-translate-y-1.5 group-hover:-rotate-6"
                />
                <h3 className="mt-6 font-display text-[1.5rem] leading-tight font-extrabold">
                  {c.word}
                </h3>
                <p className="mt-2 text-ink-2">{c.text}</p>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* The journey */}
      <section className="px-[max(5vw,16px)] pb-20 sm:pb-28">
        <div className="mx-auto max-w-[1180px]">
          <Reveal>
            <p className="font-display text-[0.8125rem] font-bold tracking-wide text-purple-deep uppercase">
              How far we&apos;ve come
            </p>
            <h2 className="mt-3 text-[clamp(2rem,4.4vw,3.25rem)] leading-[1.05] font-extrabold">
              The journey so far
            </h2>
          </Reveal>
          <ol className="relative mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {journey.map((r, i) => (
              <Reveal
                key={r.title}
                as="li"
                delay={(i % 3) * 0.06}
                className={`flex flex-col rounded-[28px] border-2 p-6 ${i === journey.length - 1 ? "border-ink" : "border-line"}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-display text-[0.75rem] font-bold text-ink-3">
                    {i === journey.length - 1
                      ? "You are here"
                      : `Step ${i + 1}`}
                  </span>
                  <Creature
                    id={pathCrew[i % pathCrew.length]}
                    mood="happy"
                    label=""
                    className="h-10 w-auto"
                  />
                </div>
                <p className="mt-3 text-[1.1rem] leading-tight font-bold">
                  {r.title}
                </p>
                <time
                  dateTime={r.iso}
                  className="mt-1 text-[0.875rem] text-ink-3"
                >
                  {r.date}
                </time>
              </Reveal>
            ))}
            <Reveal
              as="li"
              delay={0.1}
              className="flex flex-col rounded-[28px] bg-lime p-6"
            >
              <span className="font-display text-[0.75rem] font-bold text-ink">
                Up next
              </span>
              <p className="mt-3 text-[1.1rem] leading-tight font-bold">
                The MIMO app opens
              </p>
              <p className="mt-1 text-[0.875rem] text-ink-2">
                Free accounts, the crew and MIMO Labs.
              </p>
            </Reveal>
            <Reveal
              as="li"
              delay={0.16}
              className="flex flex-col rounded-[28px] border-2 border-dashed border-lav-3 p-6"
            >
              <span className="font-display text-[0.75rem] font-bold text-purple-deep">
                Someday
              </span>
              <p className="mt-3 text-[1.1rem] leading-tight font-bold">
                A team, a workspace, a community
              </p>
              <p className="mt-1 text-[0.875rem] text-ink-2">
                The bigger picture.
              </p>
            </Reveal>
          </ol>
        </div>
      </section>

      {/* The vision */}
      <section className="px-[max(5vw,16px)] pb-20 sm:pb-28">
        <div className="relative mx-auto max-w-[1180px] overflow-hidden rounded-[40px] bg-ink px-6 py-14 text-center text-white sm:px-14 sm:py-20">
          <Parallax
            speed={40}
            className="pointer-events-none absolute -top-16 -left-20 w-[50%] max-w-[26rem]"
          >
            <Blob variant={3} className="h-auto w-full text-white/[0.06]" />
          </Parallax>
          <Reveal>
            <blockquote className="relative mx-auto max-w-[18ch] font-display text-[clamp(2.1rem,5.6vw,4.25rem)] leading-[1.02] font-extrabold tracking-[-0.02em]">
              This is only the beginning.
            </blockquote>
            <p className="mt-6 font-display font-bold text-lime">
              — The MIMO vision
            </p>
          </Reveal>
          <Reveal
            delay={0.12}
            className="relative mt-12 rounded-[28px] bg-white px-3 py-8 text-ink"
          >
            <FamilyRow ids={EVERYONE} />
          </Reveal>
        </div>
      </section>

      {/* Join */}
      <section className="px-[max(5vw,16px)] pb-28">
        <Reveal className="mx-auto flex max-w-[1180px] flex-col items-start gap-6 rounded-[36px] bg-[#ffe8d9] p-7 sm:flex-row sm:items-center sm:p-10">
          <div className="flex-1">
            <p className="text-[clamp(1.5rem,3vw,2rem)] leading-tight font-extrabold">
              Believe in what we&apos;re building?
            </p>
            <p className="mt-2 max-w-[38rem] text-ink-2">
              We aren&apos;t hiring yet. But if you&apos;d like to be part of
              MIMO one day, or just want to say hi, we&apos;d love to hear from
              you.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:items-end">
            <ButtonLink href={mailto("Hello from MIMO Life")} variant="ink">
              Say hello
            </ButtonLink>
            <ButtonLink href="/changelog/" variant="white">
              Follow the journey
            </ButtonLink>
          </div>
        </Reveal>
      </section>
    </PageTransition>
  );
}
