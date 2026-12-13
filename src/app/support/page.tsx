import type { Metadata } from "next";
import Link from "next/link";
import { Bug, Lightbulb, ShieldCheck } from "lucide-react";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/Reveal";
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
        Soon! The app and accounts aren&apos;t open yet. This website is a first look at what we&apos;re building. Keep an eye
        on the <Link href="/changelog/">changelog</Link>: launch will be the first thing you see there.
      </p>
    ),
  },
  {
    q: "Is MIMO really free?",
    a: (
      <p>
        Yes. MIMO is free to get started and needs no credit card. To keep it fast for everyone, the free plan has fair-use
        limits. We may add paid options for heavy use later, but we&apos;ll never charge you without asking first. See{" "}
        <Link href="/#pricing">how free works</Link>.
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
    q: "Is MIMO open source?",
    a: (
      <p>
        The website&apos;s code is public on <a href={SITE.repo}>GitHub</a> so anyone can see how it&apos;s built, but it
        isn&apos;t released under an open-source licence. You&apos;re very welcome to report bugs and suggest ideas there.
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
    href: `${SITE.issues}/new?labels=bug&title=${encodeURIComponent("Bug: ")}`,
    cta: "Report on GitHub",
  },
  {
    icon: Lightbulb,
    title: "Got an idea?",
    text: "Features, characters, anything that would make MIMO better.",
    href: `${SITE.issues}/new?labels=idea&title=${encodeURIComponent("Idea: ")}`,
    cta: "Suggest on GitHub",
  },
  {
    icon: ShieldCheck,
    title: "Privacy request?",
    text: "Access, correction or deletion of your data.",
    href: mailto("Privacy request"),
    cta: "Email us privately",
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
        <Stagger className="mx-auto grid max-w-[1180px] gap-4 sm:grid-cols-3" gap={0.08}>
          {ways.map((w) => (
            <StaggerItem key={w.title}>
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
              <h2 id="faq" className="text-[clamp(2rem,4.4vw,3rem)] leading-[1.05] font-extrabold">
                Frequently asked questions
              </h2>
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
