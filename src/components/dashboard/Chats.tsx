"use client";

import { Lock, MessagesSquare, Search, Sparkles } from "lucide-react";
import { Creature } from "@/components/mascot/Creature";
import { ButtonLink } from "@/components/ui/Button";
import { DashHeader, useAvatar } from "./ui";

/**
 * There's no chat backend yet, so this page doesn't pretend: no fake history, no fake composer.
 * When conversations exist they'll be listed here, read from a table protected the same way as profiles.
 */
export function Chats() {
  const avatar = useAvatar();
  return (
    <div className="space-y-10">
      <DashHeader eyebrow="My chats" title="Your conversations">
        Everything you talk about with MIMO will live here, ready to pick up where you left off.
      </DashHeader>

      <section className="relative overflow-hidden rounded-[32px] bg-ink px-6 py-10 text-white sm:px-10 sm:py-14">
        <div className="relative z-10 max-w-[30rem]">
          <p className="inline-flex rounded-full bg-lime px-3 py-1 font-display text-[0.6875rem] font-bold tracking-wide text-ink uppercase">Opens at launch</p>
          <h2 className="mt-4 text-[clamp(1.5rem,3.2vw,2rem)] leading-tight font-bold">No conversations yet, and that&apos;s honest.</h2>
          <p className="mt-3 text-white/75">
            The MIMO chat isn&apos;t open yet. When it is, you&apos;ll start a conversation right here, with your account, name and crew member
            already in place.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink href="/labs/" variant="lime">
              Peek at MIMO Labs
            </ButtonLink>
            <ButtonLink href="/changelog/" variant="white">
              See what&apos;s new
            </ButtonLink>
          </div>
        </div>
        <div className="pointer-events-none absolute -right-6 -bottom-8 flex items-end gap-1 opacity-95 sm:right-6 sm:bottom-[-18px]" aria-hidden>
          <Creature id="moon" mood="thinking" label="" className="hidden h-24 w-auto sm:block" />
          <Creature id={avatar} mood="happy" label="" className="h-32 w-auto animate-bob sm:h-40" />
        </div>
      </section>

      <section aria-labelledby="coming-title">
        <h2 id="coming-title" className="font-display text-[1.25rem] font-bold">
          What this page will do
        </h2>
        <ul className="mt-5 grid gap-x-8 gap-y-6 sm:grid-cols-3">
          {[
            { icon: MessagesSquare, t: "Every conversation, saved", d: "Pick any chat back up on any device you sign in on." },
            { icon: Search, t: "Find anything", d: "Search across what you've asked and what MIMO answered." },
            { icon: Lock, t: "Yours alone", d: "Only you can read your chats. You can delete any of them, or all of them." },
          ].map(({ icon: Icon, t, d }) => (
            <li key={t} className="border-t-2 border-line pt-5">
              <Icon className="size-5 text-purple-deep" aria-hidden />
              <p className="mt-3 font-display font-bold">{t}</p>
              <p className="mt-1 text-[0.9375rem] text-ink-2">{d}</p>
            </li>
          ))}
        </ul>
        <p className="mt-8 flex items-start gap-2 text-[0.875rem] text-ink-3">
          <Sparkles className="mt-0.5 size-4 shrink-0" aria-hidden />
          These are plans for the chat, not features you can use today.
        </p>
      </section>
    </div>
  );
}
