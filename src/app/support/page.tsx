import type { Metadata } from "next";
import Link from "next/link";
import { authConfigured } from "@/lib/supabase";
import { Bug, Lightbulb, ShieldCheck } from "lucide-react";
import { Creature } from "@/components/mascot/Creature";
import type { CreatureId } from "@/components/mascot/creatures";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/Reveal";
import { Peek } from "@/components/site/Family";
import { ContactForm } from "@/components/site/ContactForm";
import { Faq, type QA } from "@/components/site/Faq";
import { PageHero, PageTransition } from "@/components/site/Page";
import { mailto, SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact & support",
  description: "Answers to common questions about MIMO, and how to reach the MIMO team.",
};

const faq: QA[] = [
  {
    q: "What is MIMO?",
    a: (
      <p>
        MIMO is a free AI assistant with a little personality. You can ask it questions, get help with writing and ideas, or
        plan your week, all with a crew of friendly characters who react as you chat.
      </p>
    ),
  },
  {
    q: "When can I start using MIMO?",
    a: (
      <p>
        {authConfigured ? (
          <>
            Soon! You can already <Link href="/signup/">create your free account</Link>, and the chat app opens next.
          </>
        ) : (
          <>Soon! The app and accounts aren&apos;t open yet. This website is a first look at what we&apos;re building.</>
        )}{" "}
        Keep an eye on the <Link href="/changelog/">changelog</Link>: launch will be the first thing you see there.
      </p>
    ),
  },
  {
    q: "Is MIMO really free?",
    a: (
      <p>
        Yes. MIMO Free is a complete plan, not a trial, and needs no credit card. It includes memory, research, voice,
        images, the personalities and MIMO Labs. MIMO Plus and MIMO Pro add more capacity for people who need it. See{" "}
        <Link href="/pricing/">the plans</Link>.
      </p>
    ),
  },
  {
    q: "What is MIMO Labs?",
    a: (
      <p>
        A separate space where you can try experiments before they&apos;re ready: new personalities, voice experiences,
        interaction styles and early features. It&apos;s free on every plan, including MIMO Free.{" "}
        <Link href="/labs/">Visit MIMO Labs</Link>.
      </p>
    ),
  },
  {
    q: "Who are Mimo and the crew?",
    a: (
      <p>
        They&apos;re MIMO&apos;s personalities. Mimo is friendly, Pebble is focused, Flick is playful, Moon is calm and Boot
        is a go-getter. Pick the one that suits the moment. There&apos;s also an extended family who mostly just hang around.{" "}
        <Link href="/#about">Meet them</Link>.
      </p>
    ),
  },
  {
    q: "Do you sell my data or show ads?",
    a: (
      <p>
        No. MIMO has no ads, and we don&apos;t sell personal data. Right now the website collects almost nothing. Our{" "}
        <Link href="/privacy/">Privacy Policy</Link> explains everything in plain language.
      </p>
    ),
  },
  {
    q: "Does this website use cookies?",
    a: (
      <p>
        No tracking or advertising cookies. We only remember your cookie choice on your device. Details are in the{" "}
        <Link href="/cookies/">Cookie Policy</Link>, and you can change your choice from &ldquo;Cookie settings&rdquo; in the
        footer.
      </p>
    ),
  },
  {
    q: "Can I trust everything MIMO says?",
    a: (
      <p>
        MIMO aims to be helpful and accurate, but like every AI it can make mistakes. Double-check anything important, and
        don&apos;t use it in place of a doctor, lawyer or financial adviser.
      </p>
    ),
  },
  {
    q: "How do I get my data deleted or make a privacy request?",
    a: (
      <p>
        Email <a href={mailto("Privacy request")}>{SITE.email}</a> with the subject &ldquo;Privacy request&rdquo; and tell us
        what you&apos;d like. We reply within one month.
      </p>
    ),
  },
];

const ways = [
  {
    icon: Bug,
    title: "Found a bug?",
    text: "Tell us what happened. Screenshots help.",
    href: mailto("Bug report", "What happened?\n\nWhat did you expect?\n\nDevice and browser:"),
    cta: "Email a bug report",
    who: "peanut" as CreatureId,
  },
  {
    icon: Lightbulb,
    title: "Got an idea?",
    text: "Features, characters, anything that would make MIMO better.",
    href: mailto("Feature idea"),
    cta: "Email your idea",
    who: "lemon" as CreatureId,
  },
  {
    icon: ShieldCheck,
    title: "Privacy request?",
    text: "Access, correction or deletion of your data.",
    href: mailto("Privacy request"),
    cta: "Email us privately",
    who: "tofu" as CreatureId,
  },
];

export default function Support() {
  return (
    <PageTransition>
      <PageHero eyebrow="Contact & support" title="How can we help?" who="moon" tint="text-[#ffe3e3]">
        <p>Find a quick answer below, or write to us. The MIMO team reads every message and replies as soon as we can.</p>
      </PageHero>

      {/* Quick routes */}
      <section className="px-[max(5vw,16px)] pb-16">
        <Stagger className="mx-auto grid max-w-[1180px] gap-x-4 gap-y-16 pt-10 sm:grid-cols-3" gap={0.08}>
          {ways.map((w, i) => (
            <StaggerItem key={w.title} className="relative">
              <Peek who={w.who} mood={i === 0 ? "surprised" : i === 1 ? "thinking" : "happy"} tilt={i === 1 ? 6 : -5} className="right-6 z-10" size="w-14 sm:w-16" />
              <a
                href={w.href}
                className="group flex h-full flex-col rounded-[28px] border-2 border-line p-6 transition-[border-color,translate,background-color] duration-300 hover:-translate-y-1 hover:border-lav-3 hover:bg-lav"
              >
                <span className="grid size-12 place-items-center rounded-2xl bg-lime transition-transform duration-300 ease-[var(--ease-spring)] group-hover:-rotate-6">
                  <w.icon className="size-5" strokeWidth={2.25} aria-hidden />
                </span>
                <span className="mt-5 font-display text-[1.05rem] font-bold">{w.title}</span>
                <span className="mt-1 flex-1 text-ink-2">{w.text}</span>
                <span className="mt-4 font-display text-[0.8125rem] font-semibold text-purple-deep underline decoration-2 underline-offset-4">
                  {w.cta}
                </span>
              </a>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      {/* FAQ + form */}
      <section className="px-[max(5vw,16px)] pb-28">
        <div className="mx-auto grid max-w-[1180px] items-start gap-16 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
          <div>
            <Reveal>
              <div className="flex items-end justify-between gap-4">
                <h2 id="faq" className="text-[clamp(2rem,4.4vw,3rem)] leading-[1.05] font-extrabold">
                  Frequently asked questions
                </h2>
                <Creature id="wedge" mood="thinking" label="" className="h-16 w-auto shrink-0 sm:h-20" />
              </div>
            </Reveal>
            <Reveal delay={0.08} className="mt-8">
              <Faq items={faq} />
            </Reveal>
          </div>
          <Reveal delay={0.12} className="pt-10 lg:sticky lg:top-24 lg:pt-12">
            <ContactForm />
          </Reveal>
        </div>
      </section>
    </PageTransition>
  );
}
