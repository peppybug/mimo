import type { Metadata } from "next";
import { Creature } from "@/components/mascot/Creature";
import type { CreatureId } from "@/components/mascot/creatures";
import { Parallax, Reveal, Stagger, StaggerItem } from "@/components/motion/Reveal";
import { Peek } from "@/components/site/Family";
import { PageHero, PageTransition } from "@/components/site/Page";
import { Blob } from "@/components/site/Shapes";
import { ButtonLink } from "@/components/ui/Button";
import { mailto } from "@/lib/site";

export const metadata: Metadata = {
  title: "MIMO Developers",
  description:
    "MIMO Developers is on our roadmap: a planned platform for building apps, tools and integrations with MIMO. It won't be available when MIMO launches.",
};

/**
 * MIMO Developers is a roadmap page. Nothing on it may suggest the platform exists today: no working-looking keys,
 * usage numbers, endpoints or buttons that pretend to do something. The code and dashboard are labelled sketches.
 */

const plans: { tag: string; title: string; text: string; who: CreatureId; tint: string; wide?: boolean }[] = [
  {
    tag: "api",
    title: "The MIMO API",
    text: "Reach MIMO's intelligence from your own code: send a conversation, get an answer back, in MIMO's voice or your own.",
    who: "pebble",
    tint: "bg-lav",
    wide: true,
  },
  {
    tag: "dashboard",
    title: "Developer dashboard",
    text: "One place for your projects, API keys, usage and account settings.",
    who: "boot",
    tint: "bg-[#dcfce7]",
  },
  {
    tag: "docs",
    title: "Documentation",
    text: "Clear guides, tutorials, an API reference and code examples you can copy.",
    who: "nib",
    tint: "bg-[#efe9ff]",
  },
  {
    tag: "playground",
    title: "API playground",
    text: "Try prompts against MIMO's models and see exactly what comes back, before you write any code.",
    who: "flick",
    tint: "bg-[#fbe7fd]",
  },
  {
    tag: "models",
    title: "Model access",
    text: "See which models are supported and pick the right one for each job, from quick replies to hard problems.",
    who: "puddle",
    tint: "bg-[#d5f5f0]",
  },
  {
    tag: "sdks",
    title: "SDKs and integrations",
    text: "Libraries for popular programming languages and ready-made connections, so adding MIMO to an app or service takes less glue code.",
    who: "scoop",
    tint: "bg-[#e0f2fe]",
    wide: true,
  },
  {
    tag: "usage",
    title: "Usage and billing",
    text: "See what your app uses, where your limits are and what it costs, before any surprises.",
    who: "lemon",
    tint: "bg-[#fff3c4]",
  },
];

const principles = [
  {
    title: "The platform should be free to join",
    text: "Our aim is that anyone can sign up, read the docs and use the playground without paying.",
  },
  {
    title: "Usage priced on what it really costs",
    text: "Using the API will likely include a free allowance, with paid usage beyond it, based on what the models and infrastructure actually cost us.",
  },
  {
    title: "Never sold as unlimited",
    text: "Every API plan will have clear limits you can see. We won't advertise unlimited usage, because it never really is.",
  },
  {
    title: "Something extra for subscribers",
    text: "We're exploring extra API credits or other developer benefits for MIMO Plus and Pro. Nothing is decided yet.",
  },
];

const roadmap = [
  {
    when: "First",
    title: "MIMO launches",
    text: "MIMO Chat and MIMO Labs come first. MIMO Developers is not part of the launch.",
    state: "In progress",
  },
  {
    when: "Then",
    title: "A small developer preview",
    text: "We plan to open the platform to a small group first, the same way we're testing MIMO Chat, and learn from what they build.",
    state: "Planned",
  },
  {
    when: "Later",
    title: "Open to every developer",
    text: "Once it's stable, affordable to run and well documented, we open it up to everyone.",
    state: "Planned",
  },
];

function Planned({ dark = false }: { dark?: boolean }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 font-display text-[0.6875rem] font-bold tracking-wide whitespace-nowrap uppercase ${dark ? "bg-white/10 text-white" : "bg-white text-ink-2"}`}
    >
      Planned
    </span>
  );
}

export default function Developers() {
  return (
    <PageTransition>
      <PageHero eyebrow="MIMO Developers" title="Build with MIMO." who="pebble" mood="thinking" tint="text-lav-2">
        <p>
          Bring MIMO&apos;s intelligence into your own applications. We&apos;re building a platform that will give developers
          the tools, documentation and infrastructure to create something new.
        </p>
        <p className="mt-6 inline-flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[20px] bg-ink px-4 py-3 text-[0.9375rem] text-white sm:text-base">
          <span className="rounded-full bg-lime px-2.5 py-0.5 font-display text-[0.6875rem] font-bold tracking-wide text-ink uppercase">
            On the roadmap
          </span>
          Not available when MIMO launches. There are no API keys or endpoints yet.
        </p>
      </PageHero>

      {/* What's planned */}
      <section className="px-[max(5vw,16px)] pb-20 sm:pb-28">
        <div className="mx-auto max-w-[1180px]">
          <Reveal>
            <p className="font-display text-[0.8125rem] font-bold tracking-wide text-purple-deep uppercase">On the drawing board</p>
            <h2 className="mt-3 max-w-[20ch] text-[clamp(2rem,4.4vw,3.25rem)] leading-[1.05] font-extrabold">
              What we&apos;re planning to build
            </h2>
            <p className="mt-4 max-w-[40rem] text-lg text-ink-2">
              These are ideas we&apos;re working towards, not features you can use today. Some may change shape on the way.
            </p>
          </Reveal>
          <Stagger className="mt-20 grid gap-x-5 gap-y-20 sm:grid-cols-2 lg:grid-cols-3" gap={0.07}>
            {plans.map((p, i) => (
              <StaggerItem
                key={p.tag}
                as="article"
                className={`relative flex flex-col rounded-[32px] p-7 pt-9 ${p.tint} ${p.wide ? "lg:col-span-2" : ""}`}
              >
                <Peek who={p.who} mood={i % 2 ? "hi" : "happy"} tilt={i % 2 ? 6 : -6} className={i % 2 ? "left-7" : "right-7"} />
                <div className={`mt-3 flex items-center gap-2.5 ${i % 2 ? "justify-end" : ""}`}>
                  <span className="font-mono text-[0.8125rem] font-semibold text-ink-3">/{p.tag}</span>
                  <Planned />
                </div>
                <h3 className="mt-3 text-[1.2rem] leading-tight font-bold">{p.title}</h3>
                <p className="mt-2 text-ink-2">{p.text}</p>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* Concept sketches */}
      <section className="px-[max(5vw,16px)] pb-20 sm:pb-28" aria-labelledby="sketch-title">
        <div className="mx-auto max-w-[1180px]">
          <Reveal>
            <p className="font-display text-[0.8125rem] font-bold tracking-wide text-purple-deep uppercase">Concept preview</p>
            <h2 id="sketch-title" className="mt-3 max-w-[22ch] text-[clamp(2rem,4.4vw,3.25rem)] leading-[1.05] font-extrabold">
              A first sketch of how it could feel
            </h2>
            <p className="mt-4 max-w-[40rem] text-lg text-ink-2">
              Drawings, not screenshots. The code below doesn&apos;t run and the dashboard doesn&apos;t exist. Names, shapes and
              details will change.
            </p>
          </Reveal>

          <div className="mt-12 grid gap-5 lg:grid-cols-[1.05fr_1fr]">
            {/* Code sketch */}
            <Reveal className="relative overflow-hidden rounded-[32px] bg-ink p-6 text-white sm:p-8">
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-[0.8125rem] text-white/60">sketch.js</span>
                <span className="rounded-full bg-lime px-2.5 py-0.5 font-display text-[0.6875rem] font-bold tracking-wide text-ink uppercase">
                  Sketch, doesn&apos;t run
                </span>
              </div>
              <pre aria-label="Example code sketch. This API does not exist yet." className="mt-6 overflow-x-auto font-mono text-[0.8125rem] leading-[1.75] sm:text-[0.9375rem]">
                <code>
                  <span className="text-white/45">{"// Not a real API yet. Just how we picture it."}</span>
                  {"\n"}
                  <span className="text-purple">const</span> reply = <span className="text-purple">await</span> mimo.
                  <span className="text-lime">chat</span>({"{"}
                  {"\n  "}crew: <span className="text-[#ffc531]">&quot;pebble&quot;</span>,
                  {"\n  "}message: <span className="text-[#ffc531]">&quot;Summarise this support ticket&quot;</span>,
                  {"\n"}
                  {"});"}
                  {"\n\n"}
                  <span className="text-purple">if</span> (reply.wantsToAct) {"{"}
                  {"\n  "}
                  <span className="text-white/45">{"// MIMO still asks before it acts."}</span>
                  {"\n  "}
                  <span className="text-purple">await</span> askYourUser(reply.confirmation);
                  {"\n"}
                  {"}"}
                  <span aria-hidden className="ml-0.5 inline-block h-[1.1em] w-[0.55em] translate-y-[0.2em] animate-pulse bg-lime" />
                </code>
              </pre>
              <div aria-hidden className="pointer-events-none absolute -right-3 -bottom-4 w-24 rotate-[-8deg] sm:w-28">
                <Creature id="wedge" mood="happy" label="" className="h-auto w-full" />
              </div>
            </Reveal>

            {/* Dashboard concept */}
            <Reveal delay={0.08} className="relative overflow-hidden rounded-[32px] border-2 border-line bg-lav p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3 px-2 pt-1 pb-4">
                <span className="font-display text-[0.9375rem] font-bold">Developer dashboard</span>
                <span className="rounded-full bg-ink px-2.5 py-0.5 font-display text-[0.6875rem] font-bold tracking-wide text-white uppercase">
                  Concept
                </span>
              </div>
              <div aria-hidden className="pointer-events-none grid select-none grid-cols-[7.5rem_1fr] gap-3 rounded-[24px] bg-white p-3 sm:grid-cols-[9rem_1fr]">
                <ul className="space-y-1 rounded-[18px] bg-lav p-2.5 text-[0.8125rem] font-semibold text-ink-2">
                  {["Projects", "API keys", "Usage", "Docs", "Settings"].map((n, i) => (
                    <li key={n} className={`rounded-xl px-2.5 py-1.5 ${i === 0 ? "bg-white text-ink shadow-[0_6px_16px_-10px_rgb(32_22_51/0.4)]" : ""}`}>
                      {n}
                    </li>
                  ))}
                </ul>
                <div className="space-y-3 p-1">
                  <div className="flex items-center gap-3 rounded-[18px] border-2 border-line p-3">
                    <Creature id="boot" mood="happy" label="" className="h-9 w-auto shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-[0.875rem] font-bold">Your first project</p>
                      <div className="mt-1.5 h-2 w-2/3 rounded-full bg-lav-2" />
                    </div>
                  </div>
                  <div className="rounded-[18px] border-2 border-dashed border-lav-3 p-3">
                    <p className="font-display text-[0.8125rem] font-bold">API keys</p>
                    <p className="mt-1 text-[0.8125rem] text-ink-3">Nothing to see here yet. Keys don&apos;t exist until the platform opens.</p>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {[0, 1, 2].map((k) => (
                      <div key={k} className="space-y-1.5 rounded-[14px] bg-lav p-2.5">
                        <div className="h-1.5 w-3/4 rounded-full bg-lav-3" />
                        <div className="h-3 w-1/2 rounded-full bg-lav-3" />
                      </div>
                    ))}
                  </div>
                  <div className="flex h-16 items-end gap-1.5 rounded-[14px] bg-lav p-2.5">
                    {[40, 65, 30, 80, 55, 70, 45, 90, 60].map((h, k) => (
                      <div key={k} className="flex-1 rounded-t-md bg-lav-3" style={{ height: `${h}%` }} />
                    ))}
                  </div>
                </div>
              </div>
              <p className="px-2 pt-4 text-[0.875rem] text-ink-3">A drawing of the idea. There are no projects, keys or usage figures behind it.</p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Access and pricing philosophy */}
      <section className="px-[max(5vw,16px)] pb-20 sm:pb-28">
        <div className="relative mx-auto max-w-[1180px] overflow-hidden rounded-[40px] bg-ink px-6 py-14 text-white sm:px-14 sm:py-20">
          <Parallax speed={40} className="pointer-events-none absolute -top-16 -right-20 w-[50%] max-w-[26rem]">
            <Blob variant={3} className="h-auto w-full text-white/[0.06]" />
          </Parallax>
          <div className="relative grid gap-12 lg:grid-cols-[1fr_1.3fr] lg:gap-16">
            <Reveal>
              <h2 className="text-[clamp(2rem,4.4vw,3rem)] leading-[1.05] font-extrabold">Accessible, like the rest of MIMO</h2>
              <p className="mt-5 text-lg text-white/75">
                Intelligence shouldn&apos;t be a luxury, and neither should building with it. This is the direction we&apos;re
                taking. Prices, allowances and limits haven&apos;t been set yet.
              </p>
              <div aria-hidden className="mt-10 flex items-end gap-2">
                {(["lemon", "wedge", "tofu"] as CreatureId[]).map((id, n) => (
                  <div key={id} className="animate-bob" style={{ animationDelay: `${-n * 1.2}s` }}>
                    <Creature
                      id={id}
                      mood={n === 1 ? "thinking" : "happy"}
                      label=""
                      className={`w-auto ${n === 1 ? "h-20" : "h-14"}`}
                    />
                  </div>
                ))}
              </div>
            </Reveal>
            <Stagger as="ol" className="space-y-7" gap={0.1}>
              {principles.map((r, i) => (
                <StaggerItem key={r.title} as="li" className="flex gap-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-lime font-display text-[0.875rem] font-bold text-ink">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="text-[1.15rem] font-bold">{r.title}</h3>
                    <p className="mt-1 text-white/75">{r.text}</p>
                  </div>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </div>
      </section>

      {/* Roadmap */}
      <section id="roadmap" className="scroll-mt-24 px-[max(5vw,16px)] pb-20 sm:pb-28">
        <div className="mx-auto max-w-[1180px]">
          <Reveal>
            <p className="font-display text-[0.8125rem] font-bold tracking-wide text-purple-deep uppercase">Roadmap</p>
            <h2 className="mt-3 max-w-[22ch] text-[clamp(2rem,4.4vw,3.25rem)] leading-[1.05] font-extrabold">
              Working towards opening the doors
            </h2>
            <p className="mt-4 max-w-[40rem] text-lg text-ink-2">
              MIMO comes first. We&apos;ll open MIMO Developers once MIMO itself is running well, step by step. We don&apos;t have
              dates yet, and we won&apos;t guess.
            </p>
          </Reveal>
          <Stagger as="ol" className="relative mt-12 grid gap-5 md:grid-cols-3" gap={0.1}>
            {roadmap.map((r, i) => (
              <StaggerItem
                key={r.title}
                as="li"
                className={`relative rounded-[32px] p-7 ${i === 0 ? "bg-lime" : "border-2 border-line bg-white"}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-[0.875rem] font-semibold text-ink-2">{r.when}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-display text-[0.6875rem] font-bold tracking-wide uppercase ${i === 0 ? "bg-ink text-white" : "bg-lav text-purple-deep"}`}
                  >
                    {r.state}
                  </span>
                </div>
                <h3 className="mt-5 text-[1.3rem] leading-tight font-extrabold">{r.title}</h3>
                <p className="mt-2 text-ink-2">{r.text}</p>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* Status */}
      <section className="px-[max(5vw,16px)] pb-28">
        <Reveal className="mx-auto flex max-w-[1180px] flex-col items-start gap-6 rounded-[36px] border-2 border-line p-7 sm:flex-row sm:items-center sm:p-10">
          <Creature id="nib" mood="hi" label="" className="h-20 w-auto shrink-0" />
          <div className="flex-1">
            <p className="font-display text-[0.8125rem] font-bold tracking-wide text-purple-deep uppercase">Status</p>
            <p className="mt-2 text-[clamp(1.4rem,2.8vw,1.85rem)] leading-tight font-extrabold">On the roadmap, after launch.</p>
            <p className="mt-2 max-w-[36rem] text-ink-2">
              Thinking about building something with MIMO? Tell us what it is. Hearing what you&apos;d make helps us decide what to
              build first.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:items-end">
            <ButtonLink href={mailto("MIMO Developers idea", "What would you like to build with MIMO?\n\n")} variant="lime">
              Tell us what you&apos;d build
            </ButtonLink>
            <ButtonLink href="/labs/" variant="outline">
              Explore MIMO Labs
            </ButtonLink>
          </div>
        </Reveal>
      </section>
    </PageTransition>
  );
}
