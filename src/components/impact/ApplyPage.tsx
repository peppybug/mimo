import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";
import { Creature } from "@/components/mascot/Creature";
import type { CreatureId } from "@/components/mascot/creatures";
import { ApplyFlow } from "@/components/impact/ApplyFlow";
import { PROGRAMMES, type Programme } from "@/lib/impact";

/** The page around an application form: what the programme is, who can apply, and the form itself. */
export function ApplyPage({
  programme,
  title,
  intro,
  who,
  eligible,
  tint,
}: {
  programme: Programme;
  title: ReactNode;
  intro: ReactNode;
  who: CreatureId;
  eligible: string[];
  tint: string;
}) {
  const p = PROGRAMMES[programme];
  return (
    <div className="px-[max(5vw,16px)] pt-28 pb-28 sm:pt-36">
      <div className="mx-auto max-w-[1180px]">
        <Link href="/impact/" className="inline-flex min-h-11 items-center gap-1.5 font-display text-[0.875rem] font-semibold text-ink-2 hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden /> MIMO Impact
        </Link>
        <div className="mt-4 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.55fr)] lg:gap-14">
          <aside className="lg:sticky lg:top-28 lg:self-start">
            <Reveal y={16}>
              <span className="inline-flex rounded-full bg-lime px-3.5 py-1.5 font-display text-[0.75rem] font-bold tracking-wide text-ink uppercase">
                Apply · {p.name}
              </span>
              <h1 className="mt-5 text-[clamp(2.1rem,5vw,3.4rem)] leading-[1.04] font-extrabold">{title}</h1>
              <div className="mt-4 text-lg text-ink-2">{intro}</div>
            </Reveal>
            <Reveal delay={0.08} className={`relative mt-8 rounded-[28px] p-6 ${tint}`}>
              <Creature id={who} mood="happy" label="" className="absolute -top-9 right-6 h-14 w-auto" />
              <p className="font-display font-bold">Who can apply</p>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-ink-2">
                {eligible.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
              <p className="mt-5 font-display font-bold">Good to know</p>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-ink-2">
                <li>Every application is read by a person. Nothing is approved automatically.</li>
                <li>Applying doesn&apos;t guarantee support. We start small, so many good applications won&apos;t be selected.</li>
                <li>It takes about 10 to 15 minutes. Please don&apos;t include sensitive details about the people you help.</li>
              </ul>
              <Link href="/impact/guidelines/" className="mt-5 inline-flex min-h-11 items-center font-display text-[0.9375rem] font-semibold text-purple-deep underline decoration-2 underline-offset-4">
                Eligibility, selection and how we use your data
              </Link>
            </Reveal>
          </aside>
          <div className="min-w-0">
            <ApplyFlow programme={programme} />
          </div>
        </div>
      </div>
    </div>
  );
}
