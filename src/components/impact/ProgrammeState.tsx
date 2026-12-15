"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { PROGRAMMES, programmeState, type Programme } from "@/lib/impact";
import { authConfigured } from "@/lib/supabase";

/*
 * The Impact page is static, but whether a programme takes applications is a switch in the database. These read
 * it in the browser. Until it has loaded (or if it can't be read) they show the closed state, so the page never
 * says a programme is open when it isn't.
 */

let cache: Promise<Record<Programme, boolean>> | null = null;
function useOpen(programme: Programme) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!authConfigured) return;
    cache ??= programmeState().catch(() => ({ for_good: false, grants: false }));
    cache.then((s) => setOpen(s[programme]));
  }, [programme]);
  return open;
}

/** The status chip next to a programme's name. */
export function ProgrammeChip({ programme, closed, dark = false }: { programme: Programme; closed: ReactNode; dark?: boolean }) {
  const open = useOpen(programme);
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-[14px] px-3 py-1 font-display text-[0.6875rem] leading-snug font-bold tracking-wide uppercase sm:rounded-full sm:whitespace-nowrap ${dark ? "bg-lime text-ink" : "bg-ink text-white"}`}
    >
      <span aria-hidden className={`size-1.5 shrink-0 rounded-full ${dark ? "bg-ink" : "bg-lime"} animate-pulse`} />
      {open ? "Accepting applications" : closed}
    </span>
  );
}

/** "How to apply", with the right answer for today. */
export function ApplyBox({ programme, dark = false }: { programme: Programme; dark?: boolean }) {
  const open = useOpen(programme);
  const p = PROGRAMMES[programme];
  const link = `inline-flex min-h-11 items-center gap-1 font-display text-[0.9375rem] font-semibold underline decoration-2 underline-offset-4 ${dark ? "text-lime" : "text-purple-deep"}`;
  return (
    <div className={`rounded-[24px] p-5 ${dark ? "bg-white/[0.07]" : "bg-white"}`}>
      <p className="font-display text-[0.9375rem] font-bold">How to apply</p>
      {open ? (
        <>
          <p className={`mt-1 ${dark ? "text-white/75" : "text-ink-2"}`}>
            Applications are open. You&apos;ll need a free MIMO account. Every application is read by a person, and applying
            doesn&apos;t guarantee support.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
            <ButtonLink href={p.href} variant={dark ? "lime" : "ink"}>
              Apply to {p.name} <ArrowRight className="size-4" aria-hidden />
            </ButtonLink>
            <Link href="/impact/guidelines/" className={link}>
              Read the guidelines
            </Link>
          </div>
        </>
      ) : (
        <>
          <p className={`mt-1 ${dark ? "text-white/75" : "text-ink-2"}`}>
            Not open yet. The application form opens when the programme is ready, and we aren&apos;t taking applications
            before then. You can already read who can apply and how we&apos;ll choose.
          </p>
          <Link href="/impact/guidelines/" className={`mt-2 ${link}`}>
            Eligibility and guidelines
          </Link>
        </>
      )}
    </div>
  );
}
