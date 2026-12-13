import type { Metadata } from "next";
import { AudioLines, Bot, FlaskConical, MousePointerClick, Rocket, Wrench } from "lucide-react";
import { Creature } from "@/components/mascot/Creature";
import type { CreatureId } from "@/components/mascot/creatures";
import { Parallax, Reveal, Stagger, StaggerItem } from "@/components/motion/Reveal";
import { Peek } from "@/components/site/Family";
import { PageHero, PageTransition } from "@/components/site/Page";
import { Blob } from "@/components/site/Shapes";
import { ButtonLink } from "@/components/ui/Button";
import { mailto } from "@/lib/site";

export const metadata: Metadata = {
  title: "MIMO Labs",
  description:
    "MIMO Labs is a separate experimental space where anyone can try new MIMO features, experimental models and prototypes. Free on every plan.",
};

const experiments: { icon: typeof Bot; title: string; text: string; who: CreatureId; tint: string }[] = [
  {
    icon: Bot,
    title: "New AI personalities",
    text: "Meet characters who haven't joined the crew yet, and help decide who makes the cut.",
    who: "bean",
    tint: "bg-[#ffe4f1]",
  },
  {
    icon: AudioLines,
    title: "Experimental voice experiences",
    text: "New voices, new ways to talk to MIMO, and conversations that feel more natural.",
    who: "puddle",
    tint: "bg-[#d5f5f0]",
  },
  {
    icon: MousePointerClick,
    title: "New interaction styles",
    text: "Fresh ideas for how you and MIMO work together, beyond the chat box.",
    who: "drip",
    tint: "bg-[#ffe8d9]",
  },
  {
    icon: Rocket,
    title: "Early access to upcoming features",
    text: "Use what we're building before it ships to everyone, and tell us what to fix.",
    who: "lemon",
    tint: "bg-[#fff3c4]",
  },
  {
    icon: Wrench,
    title: "Experimental tools and model capabilities",
    text: "Prototype tools and new model abilities, straight from the workbench.",
    who: "nib",
    tint: "bg-lav",
  },
];

const rules = [
  { title: "Free for everyone", text: "Labs is open on every plan, including MIMO Free. You don't need a subscription to explore." },
  { title: "Things will be rough", text: "Experiments can be slow, odd or broken. That's part of the fun." },
  { title: "Nothing is forever", text: "An experiment may change, graduate into MIMO or quietly disappear." },
  { title: "Your feedback decides", text: "What you like, and what you don't, shapes what we build next." },
];

export default function Labs() {
  return (
    <PageTransition>
      <PageHero eyebrow="MIMO Labs" title="For the curious." who="scoop" mood="thinking" tint="text-[#e0f2fe]">
        <p>
          A separate experimental space where you can try new MIMO features, experimental models and prototypes. Free for
          everyone, on every plan.
        </p>
      </PageHero>

      {/* Experiments */}
      <section className="px-[max(5vw,16px)] pb-20 sm:pb-28">
        <div className="mx-auto max-w-[1180px]">
          <Reveal>
            <p className="font-display text-[0.8125rem] font-bold tracking-wide text-purple-deep uppercase">On the workbench</p>
            <h2 className="mt-3 max-w-[20ch] text-[clamp(2rem,4.4vw,3.25rem)] leading-[1.05] font-extrabold">
              What you&apos;ll find inside
            </h2>
          </Reveal>
          <Stagger className="mt-20 grid gap-x-5 gap-y-20 sm:grid-cols-2 lg:grid-cols-3" gap={0.08}>
            {experiments.map((e, i) => (
              <StaggerItem key={e.title} as="article" className={`relative flex flex-col rounded-[32px] p-7 pt-9 ${e.tint} ${i === 4 ? "lg:col-span-2" : ""}`}>
                <Peek who={e.who} mood={i % 2 ? "hi" : "happy"} tilt={i % 2 ? 6 : -6} className={i % 2 ? "left-7" : "right-7"} />
                <span className="grid size-12 place-items-center rounded-2xl bg-white">
                  <e.icon className="size-5" strokeWidth={2.25} aria-hidden />
                </span>
                <h3 className="mt-5 text-[1.2rem] leading-tight font-bold">{e.title}</h3>
                <p className="mt-2 text-ink-2">{e.text}</p>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* How Labs works */}
      <section className="px-[max(5vw,16px)] pb-20 sm:pb-28">
        <div className="relative mx-auto max-w-[1180px] overflow-hidden rounded-[40px] bg-ink px-6 py-14 text-white sm:px-14 sm:py-20">
          <Parallax speed={40} className="pointer-events-none absolute -top-16 -right-20 w-[50%] max-w-[26rem]">
            <Blob variant={2} className="h-auto w-full text-white/[0.06]" />
          </Parallax>
          <div className="relative grid gap-12 lg:grid-cols-[1fr_1.3fr] lg:gap-16">
            <Reveal>
              <FlaskConical className="size-9 text-lime" strokeWidth={2} aria-hidden />
              <h2 className="mt-5 text-[clamp(2rem,4.4vw,3rem)] leading-[1.05] font-extrabold">How Labs works</h2>
              <p className="mt-5 text-lg text-white/75">
                Labs sits next to MIMO, not inside it. Your everyday MIMO stays steady while the experiments happen here.
              </p>
              <div aria-hidden className="mt-10 flex items-end gap-2">
                {(["wedge", "scoop", "peanut"] as CreatureId[]).map((id, n) => (
                  <div key={id} className="animate-bob" style={{ animationDelay: `${-n * 1.2}s` }}>
                    <Creature id={id} mood={n === 1 ? "thinking" : "happy"} label="" className={`w-auto ${n === 1 ? "h-20" : "h-14"}`} />
                  </div>
                ))}
              </div>
            </Reveal>
            <Stagger as="ol" className="space-y-7" gap={0.1}>
              {rules.map((r, i) => (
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

      {/* Status */}
      <section className="px-[max(5vw,16px)] pb-28">
        <Reveal className="mx-auto flex max-w-[1180px] flex-col items-start gap-6 rounded-[36px] border-2 border-line p-7 sm:flex-row sm:items-center sm:p-10">
          <Creature id="tofu" mood="hi" label="" className="h-20 w-auto shrink-0" />
          <div className="flex-1">
            <p className="font-display text-[0.8125rem] font-bold tracking-wide text-purple-deep uppercase">Status</p>
            <p className="mt-2 text-[clamp(1.4rem,2.8vw,1.85rem)] leading-tight font-extrabold">Labs opens with MIMO.</p>
            <p className="mt-2 max-w-[36rem] text-ink-2">
              Got an experiment you&apos;d love to see? Tell us. The best ideas might end up on the workbench.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:items-end">
            <ButtonLink href={mailto("Labs idea")} variant="lime">
              Suggest an experiment
            </ButtonLink>
            <ButtonLink href="/pricing/" variant="outline">
              See the plans
            </ButtonLink>
          </div>
        </Reveal>
      </section>
    </PageTransition>
  );
}
