import type { Metadata } from "next";
import Link from "next/link";
import { Creature } from "@/components/mascot/Creature";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/Reveal";
import { Peek } from "@/components/site/Family";
import { PageHero, PageTransition } from "@/components/site/Page";
import { ButtonLink } from "@/components/ui/Button";
import { TextSizeControl } from "@/components/ui/TextSizeControl";
import { ASK_TIPS } from "@/lib/guide";
import { mailto, SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Accessibility",
  description: "Make MIMO easier to read and use: bigger text, calmer motion, keyboard and screen-reader support, and a plain-language guide to asking MIMO for help.",
};

/*
 * Only what works today is described as working. MIMO Easy and voice are labelled as after launch.
 */

const tips = ASK_TIPS;

const today = [
  "Text size: Standard, Large or Larger, on this page or in your account settings.",
  "Calmer motion: MIMO follows your device's reduced-motion setting, and you can switch animations down in your account.",
  "Keyboard: every page works without a mouse, with a visible focus outline and a \"Skip to content\" link.",
  "Screen readers: buttons and form fields have labels, and messages like errors are announced.",
  "Readable colours: text is designed to meet WCAG 2.1 AA contrast, and we check pages with automated accessibility tests.",
  "Plain error messages that say what happened and what to do next.",
];

const later = [
  { t: "Easy Mode", d: "An optional, calmer version of MIMO: larger text, fewer settings, clear navigation. Switch back whenever you like." },
  { t: "Voice", d: "Talk to MIMO instead of typing, and interrupt to ask a follow-up. Only once voice genuinely works." },
  { t: "Everyday help", d: "Patient, step-by-step help with phones, video calls, email, letters and staying safe from scams." },
  { t: "Your level of detail", d: "Choose short answers or full explanations, and change it any time." },
];

export default function Accessibility() {
  return (
    <PageTransition>
      <PageHero eyebrow="Accessibility" title="AI without the learning curve." who="moon" mood="happy">
        MIMO should be easy for everyone, whether you use AI every day or have never tried it. Here&apos;s how to make it
        comfortable for you.
      </PageHero>

      {/* Text size, for everyone */}
      <section id="text-size" className="scroll-mt-24 px-[max(5vw,16px)] pb-20 sm:pb-24">
        <Reveal className="relative mx-auto max-w-[1180px] rounded-[40px] bg-lav px-6 py-10 sm:px-12 sm:py-14">
          <Peek who="nib" mood="happy" tilt={-6} className="right-10" />
          <h2 className="text-[clamp(1.75rem,3.6vw,2.5rem)] leading-tight font-extrabold">Text size</h2>
          <p className="mt-2 max-w-[38rem] text-lg text-ink-2">
            Changes straight away, everywhere in MIMO. It&apos;s remembered on this device, and if you&apos;re signed in,
            on your account too.
          </p>
          <div className="mt-7 max-w-[46rem]">
            <TextSizeControl />
          </div>
          <p className="mt-5 text-ink-2">
            Your browser&apos;s zoom works as well: hold Ctrl (or Cmd on a Mac) and press +, or pinch to zoom on a phone.
          </p>
        </Reveal>
      </section>

      {/* Getting started */}
      <section className="px-[max(5vw,16px)] pb-20 sm:pb-24">
        <div className="mx-auto max-w-[1180px]">
          <Reveal>
            <p className="font-display text-[0.8125rem] font-bold tracking-wide text-purple-deep uppercase">New to AI?</p>
            <h2 className="mt-3 max-w-[22ch] text-[clamp(2rem,4.4vw,3.25rem)] leading-[1.05] font-extrabold">How to ask MIMO for help</h2>
            <p className="mt-4 max-w-[40rem] text-lg text-ink-2">You don&apos;t need to know anything about AI. If you can write a message, you can use MIMO.</p>
          </Reveal>
          <Stagger className="mt-10 grid gap-4 sm:grid-cols-2" gap={0.07}>
            {tips.map((x, i) => (
              <StaggerItem key={x.t} as="article" className="rounded-[28px] border-2 border-line p-6">
                <span className="grid size-9 place-items-center rounded-full bg-ink font-display text-[0.9375rem] font-bold text-white">{i + 1}</span>
                <h3 className="mt-4 text-[1.25rem] font-bold">{x.t}</h3>
                <p className="mt-1.5 text-ink-2">{x.d}</p>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* Safety */}
      <section className="px-[max(5vw,16px)] pb-20 sm:pb-24">
        <Reveal className="mx-auto grid max-w-[1180px] items-center gap-8 rounded-[40px] bg-ink px-6 py-10 text-white sm:px-12 sm:py-14 md:grid-cols-[1fr_auto]">
          <div>
            <h2 className="text-[clamp(1.75rem,3.6vw,2.5rem)] leading-tight font-extrabold">Staying safe</h2>
            <ul className="mt-5 max-w-[44rem] list-disc space-y-2 pl-5 text-white/80">
              <li>MIMO is built never to ask for your passwords, PINs, verification codes or bank card details. Don&apos;t share them with MIMO, or with anyone who contacts you out of the blue.</li>
              <li>MIMO can help you think about whether a message looks suspicious, but it can&apos;t check whether something is genuine. When in doubt, contact the company or bank yourself, using details you look up.</li>
              <li>MIMO won&apos;t send, buy or book anything without asking you first.</li>
            </ul>
          </div>
          <Creature id="pebble" mood="happy" label="" className="mx-auto h-28 w-auto md:h-36" />
        </Reveal>
      </section>

      {/* Today */}
      <section className="px-[max(5vw,16px)] pb-20 sm:pb-24">
        <div className="mx-auto grid max-w-[1180px] gap-10 lg:grid-cols-[1fr_1.2fr] lg:gap-14">
          <Reveal>
            <h2 className="text-[clamp(1.75rem,3.6vw,2.5rem)] leading-tight font-extrabold">What MIMO does today</h2>
            <p className="mt-3 text-lg text-ink-2">
              Accessibility is part of MIMO on every plan, including Free. It will never be an extra you pay for.
            </p>
          </Reveal>
          <Reveal delay={0.06}>
            <ul className="space-y-3">
              {today.map((x) => (
                <li key={x} className="flex gap-3 rounded-2xl bg-lav px-4 py-3">
                  <span aria-hidden className="mt-2 size-2 shrink-0 rounded-full bg-purple-strong" />
                  <span>{x}</span>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* Later */}
      <section className="px-[max(5vw,16px)] pb-20 sm:pb-24">
        <div className="mx-auto max-w-[1180px]">
          <Reveal className="flex flex-wrap items-center gap-3">
            <h2 className="text-[clamp(1.75rem,3.6vw,2.5rem)] leading-tight font-extrabold">Coming after launch: MIMO Easy</h2>
            <span className="rounded-full border-2 border-line px-3 py-1 font-display text-[0.6875rem] font-bold tracking-wide text-ink-2 uppercase">
              In planning
            </span>
          </Reveal>
          <Reveal delay={0.04}>
            <p className="mt-3 max-w-[44rem] text-lg text-ink-2">
              An optional way to use MIMO, built for anyone who&apos;d like things simpler. It&apos;s part of MIMO, not a
              separate product, and it won&apos;t cost extra. None of this is available yet.
            </p>
          </Reveal>
          <Stagger className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" gap={0.07}>
            {later.map((x) => (
              <StaggerItem key={x.t} as="article" className="rounded-[28px] border-2 border-dashed border-lav-3 p-6">
                <h3 className="text-[1.15rem] font-bold">{x.t}</h3>
                <p className="mt-1.5 text-ink-2">{x.d}</p>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* Limits + contact */}
      <section className="px-[max(5vw,16px)] pb-28">
        <Reveal className="mx-auto max-w-[1180px] border-t-2 border-line pt-10">
          <div className="grid gap-10 md:grid-cols-2">
            <div>
              <h2 className="text-[1.5rem] font-extrabold">Known limits</h2>
              <ul className="mt-4 list-disc space-y-2 pl-5 text-ink-2">
                <li>Voice isn&apos;t available yet.</li>
                <li>The website is in English. MIMO&apos;s answers follow your language, for example English or Dutch.</li>
                <li>Motion settings for visitors who aren&apos;t signed in follow the device&apos;s own setting.</li>
                <li>We haven&apos;t had an independent accessibility audit yet.</li>
              </ul>
            </div>
            <div>
              <h2 className="text-[1.5rem] font-extrabold">Something hard to use?</h2>
              <p className="mt-4 text-ink-2">
                Tell us what got in the way. It helps us more than anything. Email {SITE.email}.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <ButtonLink href={mailto("Accessibility feedback")} variant="ink">
                  Send feedback
                </ButtonLink>
                <Link href="/account/settings/" className="inline-flex min-h-12 items-center px-2 font-display text-[0.875rem] font-semibold text-purple-deep underline decoration-2 underline-offset-4">
                  Account settings
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </PageTransition>
  );
}
