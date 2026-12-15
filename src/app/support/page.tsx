import type { Metadata } from "next";
import Link from "next/link";
import { authConfigured } from "@/lib/supabase";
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

/** Marks where something stands, so plans are never mistaken for features that exist today. */
type Stage = "testing" | "building" | "later";
const STAGE: Record<Stage, { label: string; cls: string }> = {
  testing: { label: "In private testing", cls: "bg-lime text-ink" },
  building: { label: "In development", cls: "bg-lav text-purple-deep" },
  later: { label: "Long-term goal", cls: "border-2 border-line text-ink-2" },
};
function Status({ stage }: { stage: Stage }) {
  const { label, cls } = STAGE[stage];
  return (
    <span className={`mr-1.5 inline-block rounded-full px-2.5 py-0.5 align-[0.1em] font-display text-[0.6875rem] font-bold tracking-wide whitespace-nowrap uppercase ${cls}`}>
      {label}
    </span>
  );
}

const about: QA[] = [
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
    q: "What is MIMO for? What are you trying to achieve?",
    a: (
      <>
        <p>
          Our mission fits in one line: <strong>intelligence shouldn&apos;t be a luxury.</strong> Good AI can help you think
          something through, create, learn, research and get things done, and we don&apos;t think that should depend on how
          much you can pay.
        </p>
        <p>
          So we&apos;re building more than a chat window: MIMO Chat for everyday questions, MIMO Labs for trying new ideas
          early, and MIMO Business for teams, all with the same assistant at the centre.
        </p>
        <p>
          <Status stage="later" />
          For now, MIMO&apos;s answers are written by AI models from other companies (see &ldquo;What AI model does MIMO
          use?&rdquo;). In the long run we want to develop our own AI technology, so MIMO depends less on outside providers.
          That&apos;s a later stage, not something we&apos;re working on today, and we have no date for it.
        </p>
      </>
    ),
  },
  {
    q: "Why should I use MIMO instead of ChatGPT or other AI assistants?",
    a: (
      <>
        <p>
          ChatGPT and the other big assistants are impressive, and MIMO isn&apos;t meant to be a copy of any of them. MIMO is
          still being tested, so we won&apos;t claim it&apos;s better. Here&apos;s what we&apos;re doing differently:
        </p>
        <ul>
          <li>
            <strong>A free plan that&apos;s actually useful.</strong> Free is meant to be a complete way to use MIMO, not a
            teaser for a paid plan.
          </li>
          <li>
            <Status stage="testing" />
            <strong>Its own personality.</strong> Pick a crew member, such as calm Moon or playful Flick, and MIMO answers in
            that style. The characters and colours are MIMO&apos;s own, not a blank text box.
          </li>
          <li>
            <Status stage="testing" />
            <strong>One account on every device.</strong> MIMO runs in your browser on a phone, tablet or computer, and your
            conversations follow your account.
          </li>
          <li>
            <Status stage="building" />
            <strong>Memory and personalisation,</strong> so MIMO can remember what matters to you across conversations. Today it
            knows your chosen name and crew member, but it doesn&apos;t remember other conversations yet.
          </li>
          <li>
            <Status stage="building" />
            <strong>Specialised agents</strong> for jobs like research, writing and business tasks, which plan the steps and
            prepare the work.
          </li>
          <li>
            <Status stage="building" />
            <strong>Voice and connections to your apps,</strong> always asking you before anything is sent, bought or booked.
          </li>
        </ul>
      </>
    ),
  },
  {
    q: "Is MIMO really free?",
    a: (
      <p>
        Yes. MIMO Free is a complete plan, not a trial, and needs no credit card. It includes memory, research, voice,
        images, the personalities and MIMO Labs. MIMO Plus and MIMO Pro add more capacity for people who need it. See{" "}
        <Link href="/pricing/">the plans</Link>. Some of these features are still being built, so not all of them are in
        the test version yet.
      </p>
    ),
  },
  {
    q: "When can I start using MIMO?",
    a: (
      <p>
        {authConfigured ? (
          <>
            Soon! You can already <Link href="/signup/">create your free account</Link>. MIMO Chat is being tested with a small
            group first, and opens to everyone after that.
          </>
        ) : (
          <>Soon! The app and accounts aren&apos;t open yet. This website is a first look at what we&apos;re building.</>
        )}{" "}
        Keep an eye on the <Link href="/changelog/">changelog</Link>: launch will be the first thing you see there.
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
];

const how: QA[] = [
  {
    q: "What AI model does MIMO use?",
    a: (
      <>
        <p>
          Not just one. MIMO has its own layer in between you and the AI models: its personality, its rules and your
          conversations live with MIMO, and the model that writes the answer can change. You get the same MIMO whichever
          model replies, and the app shows which model answered under each message.
        </p>
        <ul>
          <li>
            <Status stage="building" />
            <strong>Several providers.</strong> We&apos;ve built connections for models from Anthropic, OpenAI and Google. We
            switch each provider on only once it has been tested, and that testing is still under way.
          </li>
          <li>
            <Status stage="testing" />
            <strong>A backup when a model fails.</strong> Each task has a list of models in order. If one is down or
            overloaded before it starts answering, the next one takes over. Models that can&apos;t read the image or PDF you
            attached are skipped.
          </li>
          <li>
            <Status stage="building" />
            <strong>Smarter routing:</strong> picking the model that suits each question best, such as a quick one for simple
            questions and a stronger one for hard problems.
          </li>
          <li>
            <Status stage="later" />
            <strong>Our own models.</strong> Using models from established providers lets us build MIMO now. In the long run
            we want to develop our own, but that&apos;s a later stage.
          </li>
        </ul>
      </>
    ),
  },
  {
    q: "How does MIMO approach controversial or sensitive topics?",
    a: (
      <>
        <p>
          MIMO should be neutral in how it treats people, but not artificially neutral about evidence. When one position is
          much better supported by reliable evidence, MIMO should be able to say so and explain why, rather than pretend
          every view is equally strong.
        </p>
        <p>
          That means telling different kinds of questions apart: facts that can be checked, philosophical arguments,
          interpretations, and matters of personal belief. A question about religion, for example, can involve historical
          evidence, logical reasoning and metaphysical claims, and each of those is weighed differently.
        </p>
        <p>
          We&apos;d rather MIMO be intellectually honest than artificially balanced: it should question assumptions, show its
          reasoning and admit uncertainty, without pushing personal beliefs on you.
        </p>
        <p>
          <Status stage="building" />
          This is how we&apos;re designing MIMO to behave. We&apos;ll test it thoroughly before launch and keep improving it
          wherever it falls short.
        </p>
      </>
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
    q: "What is MIMO Labs?",
    a: (
      <p>
        A separate space where you can try experiments before they&apos;re ready: new personalities, voice experiences,
        interaction styles and early features. It&apos;s free on every plan, including MIMO Free.{" "}
        <Link href="/labs/">Visit MIMO Labs</Link>.
      </p>
    ),
  },
];

const privacy: QA[] = [
  {
    q: "Does affordability come at the expense of privacy?",
    a: (
      <>
        <p>
          <strong>Hell no.</strong> We believe powerful AI should be affordable without your privacy being the price you pay.
          MIMO has no ads, and we don&apos;t sell personal data. Here&apos;s what actually happens to your data:
        </p>
        <ul>
          <li>
            <strong>Your account:</strong> your email address, your password (stored only as a one-way hash, so nobody at
            MIMO can see it), the name and avatar you choose, your plan, and when you signed up and last signed in. If you use
            &ldquo;Continue with Google&rdquo;, also the name and email Google shares.
          </li>
          <li>
            <strong>Conversations and files:</strong> we store your messages, MIMO&apos;s answers and the files you attach, so
            you can pick up where you left off on any device. Files sit in a private folder only your account can open. We
            don&apos;t read your conversations unless you ask us to help with a problem, or we have to deal with abuse or a
            legal obligation.
          </li>
          <li>
            <strong>AI providers:</strong> to write an answer, your message, the earlier part of the conversation and its
            files are sent to the company whose model answers. They don&apos;t get your email address or password. Providers
            may keep requests for a limited time under their own policies, for example to detect abuse.
          </li>
          <li>
            <strong>Usage records:</strong> for every answer we record when it happened, which model wrote it, how many
            tokens it used and what it cost us, to apply fair-use limits and keep spending under control. These records
            contain no message content.
          </li>
          <li>
            <strong>Children:</strong> you need to be at least 16 to create a MIMO account. If you think a child under 16
            has given us personal data, tell us and we&apos;ll delete it.
          </li>
        </ul>
        <p>
          The <Link href="/privacy/">Privacy Policy</Link> has the full details, including every company we work with.
        </p>
      </>
    ),
  },
  {
    q: "How do I delete my conversations or my account?",
    a: (
      <>
        <ul>
          <li>
            <strong>One conversation:</strong> delete it in MIMO Chat. Its messages and attached files are deleted. The usage
            records for it (time, model, tokens and cost, never content) stay with your account until you delete the
            account.
          </li>
          <li>
            <strong>Your whole account:</strong> open <Link href="/account/security/">Account, then Security</Link>, and choose &ldquo;Delete my
            account&rdquo;. That removes your account, profile, conversations, files and usage records.
          </li>
        </ul>
        <p>
          What remains is one anonymous line per AI request (when it happened, what it cost and whether it worked), with no
          link to you and no content, so our spending limits stay accurate. Our providers&apos; security logs and encrypted
          backups can hold your data for a limited time until they&apos;re overwritten.
        </p>
        <p>
          For anything else, such as a copy of your data or a correction, email{" "}
          <a href={mailto("Privacy request")}>{SITE.email}</a> with the subject &ldquo;Privacy request&rdquo;. We reply within
          one month.
        </p>
      </>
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
];

const groups = [
  { id: "faq-about", title: "About MIMO", items: about },
  { id: "faq-how", title: "How MIMO works", items: how },
  { id: "faq-privacy", title: "Privacy and your data", items: privacy },
];

const ways = [
  {
    title: "Found a bug?",
    text: "Tell us what happened. Screenshots help.",
    href: mailto("Bug report", "What happened?\n\nWhat did you expect?\n\nDevice and browser:"),
    cta: "Email a bug report",
    who: "peanut" as CreatureId,
  },
  {
    title: "Got an idea?",
    text: "Features, characters, anything that would make MIMO better.",
    href: mailto("Feature idea"),
    cta: "Email your idea",
    who: "lemon" as CreatureId,
  },
  {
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
                <span className="font-display text-[1.05rem] font-bold">{w.title}</span>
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
            <Reveal delay={0.08} className="mt-6">
              <nav aria-label="FAQ topics" className="-mx-[max(5vw,16px)] overflow-x-auto px-[max(5vw,16px)] [scrollbar-width:none] lg:mx-0 lg:px-0">
                <ul className="flex w-max gap-2">
                  {groups.map((g) => (
                    <li key={g.id}>
                      <a
                        href={`#${g.id}`}
                        className="inline-flex min-h-11 items-center rounded-full border-2 border-line px-4 font-display text-[0.8125rem] font-bold whitespace-nowrap transition-colors hover:border-lav-3 hover:bg-lav"
                      >
                        {g.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            </Reveal>
            <div className="mt-10 space-y-12">
              {groups.map((g, i) => (
                <Reveal key={g.id} delay={0.08}>
                  <section aria-labelledby={g.id}>
                    <h3 id={g.id} className="mb-4 scroll-mt-28 font-display text-[1.25rem] font-bold">
                      {g.title}
                    </h3>
                    <Faq items={g.items} level="h4" defaultOpen={i === 0 ? 0 : null} />
                  </section>
                </Reveal>
              ))}
            </div>
          </div>
          <Reveal delay={0.12} className="pt-10 lg:sticky lg:top-24 lg:pt-12">
            <ContactForm />
          </Reveal>
        </div>
      </section>
    </PageTransition>
  );
}
