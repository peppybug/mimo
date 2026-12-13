"use client";

import { Lock, MessageSquarePlus, MessagesSquare, Paperclip } from "lucide-react";
import { Creature } from "@/components/mascot/Creature";
import { ButtonLink } from "@/components/ui/Button";
import { ConversationLinks, useChatData } from "./ChatData";
import { DashHeader, Empty, useAvatar } from "./ui";

/**
 * The conversation list is read straight from the conversations table, where RLS limits rows to the signed-in person.
 * People without chat access (it's in private testing) see that plainly instead of an empty composer.
 */
export function Chats() {
  const avatar = useAvatar();
  const data = useChatData();
  const { conversations, failed, access } = data;

  if (!access)
    return (
      <div className="space-y-10">
        <DashHeader eyebrow="My chats" title="Your conversations">
          Everything you talk about with MIMO lives here, ready to pick up where you left off.
        </DashHeader>
        <section className="relative overflow-hidden rounded-[32px] bg-ink px-6 py-10 text-white sm:px-10 sm:py-14">
          <div className="relative z-10 max-w-[30rem]">
            <p className="inline-flex rounded-full bg-lime px-3 py-1 font-display text-[0.6875rem] font-bold tracking-wide text-ink uppercase">Private testing</p>
            <h2 className="mt-4 text-[clamp(1.5rem,3.2vw,2rem)] leading-tight font-bold">MIMO chat isn&apos;t open to your account yet.</h2>
            <p className="mt-3 text-white/75">
              We&apos;re testing it with a small group first. When it opens to you, you&apos;ll start conversations from here, with your name and
              crew member already in place.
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
      </div>
    );

  return (
    <div className="space-y-10">
      <DashHeader
        eyebrow="My chats"
        title="Your conversations"
        side={
          <ButtonLink href="/chat/" variant="lime" className="shrink-0">
            <MessageSquarePlus className="size-[1.125rem]" aria-hidden /> New chat
          </ButtonLink>
        }
      >
        Pick any conversation back up, on any device you sign in on.
      </DashHeader>

      {failed ? (
        <p className="rounded-[24px] bg-lav p-5 text-ink-2">We couldn&apos;t load your conversations right now. Please try again in a moment.</p>
      ) : !conversations ? (
        <div className="h-60 animate-pulse rounded-[24px] bg-lav" aria-hidden />
      ) : conversations.length ? (
        <ConversationLinks items={conversations} />
      ) : (
        <Empty title="No conversations yet" who="moon">
          Start one and it&apos;ll be saved here automatically.
        </Empty>
      )}

      <ul className="grid gap-x-8 gap-y-6 sm:grid-cols-3">
        {[
          { icon: MessagesSquare, t: "Saved as you go", d: "Every message is stored with your account, so you can continue anywhere." },
          { icon: Paperclip, t: "Files stay private", d: "Images and documents you attach are stored in your own private folder." },
          { icon: Lock, t: "Yours alone", d: "Only you can read your chats. Deleting a chat deletes its messages and files." },
        ].map(({ icon: Icon, t, d }) => (
          <li key={t} className="border-t-2 border-line pt-5">
            <Icon className="size-5 text-purple-deep" aria-hidden />
            <p className="mt-3 font-display font-bold">{t}</p>
            <p className="mt-1 text-[0.9375rem] text-ink-2">{d}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
