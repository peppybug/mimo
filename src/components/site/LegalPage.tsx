import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import type { CreatureId } from "@/components/mascot/creatures";
import { Reveal } from "@/components/motion/Reveal";
import { SITE } from "@/lib/site";
import { PageHero, PageTransition } from "./Page";

export type Section = { id: string; title: string; body: ReactNode };

/** A legal document: hero, a table of contents (sticky on desktop) and numbered sections. */
export function LegalPage({
  eyebrow,
  title,
  intro,
  sections,
  who = "pebble",
  updated = SITE.legalUpdated,
}: {
  eyebrow: string;
  title: string;
  intro: ReactNode;
  sections: Section[];
  who?: CreatureId;
  /** When this document last changed; defaults to the shared date in SITE. */
  updated?: string;
}) {
  const toc = (
    <ol className="space-y-0.5 text-[0.9375rem]">
      {sections.map((s, i) => (
        <li key={s.id}>
          <a href={`#${s.id}`} className="flex gap-2.5 rounded-xl px-3 py-2 text-ink-2 transition-colors hover:bg-lav hover:text-ink">
            <span className="w-5 shrink-0 font-display text-[0.75rem] leading-6 font-bold text-purple-deep">{i + 1}</span>
            {s.title}
          </a>
        </li>
      ))}
    </ol>
  );

  return (
    <PageTransition>
      <PageHero eyebrow={eyebrow} title={title} who={who} mood="hi">
        {intro}
        <p className="mt-4 text-[0.9375rem] text-ink-3">Last updated {updated}</p>
      </PageHero>

      <div className="px-[max(5vw,16px)] pb-28">
        <div className="mx-auto grid max-w-[1180px] gap-10 lg:grid-cols-[16rem_1fr] lg:gap-16">
          {/* Contents: a collapsible list on small screens, sticky on large ones */}
          <nav aria-label="On this page" className="lg:sticky lg:top-24 lg:self-start">
            <details className="group rounded-[24px] bg-lav p-2 lg:hidden">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between px-3 font-display text-[0.875rem] font-bold">
                On this page
                <ChevronDown className="size-5 transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <div className="pt-1">{toc}</div>
            </details>
            <div className="hidden lg:block">
              <p className="mb-2 px-3 font-display text-[0.75rem] font-bold tracking-wide text-ink-3 uppercase">On this page</p>
              {toc}
            </div>
          </nav>

          <div className="legal max-w-[44rem]">
            {sections.map((s, i) => (
              <Reveal key={s.id} y={18}>
                <section id={s.id} className={`scroll-mt-28 pb-10 ${i ? "border-t border-line pt-8" : ""}`}>
                  <h2 className="flex items-baseline gap-3 text-[clamp(1.35rem,2.6vw,1.75rem)] leading-tight font-bold">
                    <span className="font-display text-[0.875rem] text-purple-deep">{String(i + 1).padStart(2, "0")}</span>
                    {s.title}
                  </h2>
                  <div className="mt-4 space-y-4 text-[1.0625rem] leading-relaxed text-ink-2">{s.body}</div>
                </section>
              </Reveal>
            ))}
            <p className="mt-4 rounded-[24px] bg-lav p-6 text-ink-2">
              Questions about this page? Email{" "}
              <a className="font-semibold text-purple-deep underline decoration-2 underline-offset-4" href={`mailto:${SITE.email}`}>
                {SITE.email}
              </a>{" "}
              or visit{" "}
              <Link className="font-semibold text-purple-deep underline decoration-2 underline-offset-4" href="/support/">
                Contact &amp; support
              </Link>
              .
            </p>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
