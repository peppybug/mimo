"use client";

import Link from "next/link";
import { ArrowRight, Check, Info } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Creature } from "@/components/mascot/Creature";
import { PLAN_ORDER, PLANS } from "@/lib/plans";
import { Block, DashHeader, Empty, Tag, fmtDate } from "./ui";

/**
 * The plan comes from profiles.plan, which only the server can change (users have no update grant on it).
 * Plus and Pro aren't on sale, so there are no upgrade buttons: nothing here can charge anyone.
 */
export function PlanSection() {
  const { user, profile } = useAuth();
  const current = PLANS[profile?.plan ?? "free"];
  const others = PLAN_ORDER.filter((p) => p !== current.id).map((p) => PLANS[p]);
  const anyOnSale = others.some((p) => p.onSale);

  return (
    <div className="space-y-12">
      <DashHeader eyebrow="My plan" title="Your plan">
        What you have today, and what&apos;s coming.
      </DashHeader>

      <section aria-labelledby="current-title" className="relative overflow-hidden rounded-[32px] bg-lav p-6 sm:p-9">
        <div className="relative z-10 max-w-[34rem]">
          <Tag tone="lime">Current plan</Tag>
          <h2 id="current-title" className="mt-3 font-display text-[clamp(1.75rem,4vw,2.5rem)] leading-none font-extrabold" data-testid="plan-name">
            {current.name}
          </h2>
          <p className="mt-3 text-[1.0625rem] text-ink-2">
            {current.id === "free"
              ? "A complete AI experience, not a trial. It doesn't run out, and there's nothing to pay."
              : "Thanks for supporting MIMO."}
          </p>
          <p className="mt-2 text-[0.875rem] text-ink-3">On MIMO since {fmtDate(profile?.created_at ?? user?.created_at)}.</p>
        </div>
        <Creature id={current.who} mood="happy" label="" className="pointer-events-none absolute -right-4 -bottom-6 h-28 w-auto opacity-90 sm:right-8 sm:bottom-6 sm:h-36" />
      </section>

      <Block title="What's included">
        <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
          {current.features.map((f) => (
            <li key={f} className="flex items-start gap-2.5">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-lime">
                <Check className="size-3" strokeWidth={3.5} aria-hidden />
              </span>
              {f}
            </li>
          ))}
        </ul>
      </Block>

      <Block title="Usage">
        <Empty title="Nothing to measure yet" who="pebble">
          Your allowance and what you&apos;ve used will show here once the MIMO chat opens. We don&apos;t make up numbers in the meantime.
        </Empty>
      </Block>

      <Block
        title="Other plans"
        intro={anyOnSale ? undefined : "Plus and Pro aren't on sale yet, so there's nothing to buy and nothing to pay."}
        action={
          <Link href="/pricing/" className="inline-flex min-h-11 items-center gap-1 font-display text-[0.875rem] font-semibold text-purple-deep hover:underline">
            Compare plans <ArrowRight className="size-4" aria-hidden />
          </Link>
        }
      >
        <ul className="grid gap-4 md:grid-cols-2">
          {others.map((p) => (
            <li key={p.id} className="flex items-start gap-4 rounded-[24px] border-2 border-line p-5">
              <span className="grid size-14 shrink-0 place-items-center rounded-[18px] bg-lav">
                <Creature id={p.who} mood="hi" label="" className="h-[64%] w-auto" />
              </span>
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 font-display font-bold">
                  {p.name}
                  {!p.onSale && <Tag tone="line">Not on sale yet</Tag>}
                </p>
                <p className="mt-0.5 text-[0.9375rem] text-ink-2">
                  {p.price}
                  {p.per} · {p.tagline}
                </p>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-5 flex items-start gap-2 text-[0.875rem] text-ink-3">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
          When paid plans open, you&apos;ll be able to change plan here. Billing will never start without you choosing it.
        </p>
      </Block>
    </div>
  );
}
