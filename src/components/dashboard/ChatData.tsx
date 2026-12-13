"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { listConversations, type Conversation } from "@/lib/chat";
import { supabase } from "@/lib/supabase";
import { Empty } from "./ui";

export type Usage = { conversations: number; messages: number; input_tokens: number; output_tokens: number };

/** The first moment of this calendar month (UTC): usage is counted per month. */
export function monthStart(d = new Date()) {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString();
}

/**
 * Real numbers only: conversations come from the conversations table (RLS: own rows), usage from my_usage(),
 * which sums the caller's own usage_events. Nothing is estimated here; when a query fails the UI says so.
 */
export function useChatData() {
  const { user, profile } = useAuth();
  const [conversations, setConversations] = useState<Conversation[] | null>(null);
  const [usage, setUsage] = useState<Usage | null>(null);
  const [failed, setFailed] = useState(false);
  const access = !!profile?.ai_access;

  useEffect(() => {
    if (!user) return;
    let live = true;
    Promise.all([listConversations(), supabase().rpc("my_usage", { since: monthStart() }).single()]).then(
      ([list, u]) => {
        if (!live) return;
        if (u.error) throw u.error;
        const r = u.data as Record<string, number | string>;
        setConversations(list);
        setUsage({
          conversations: Number(r.conversations),
          messages: Number(r.messages),
          input_tokens: Number(r.input_tokens),
          output_tokens: Number(r.output_tokens),
        });
      },
      () => live && setFailed(true),
    ).catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [user]);

  return { conversations, usage, failed, access };
}

const fmt = (n: number) => new Intl.NumberFormat("en-GB", { notation: n >= 100000 ? "compact" : "standard" }).format(n);

export function relTime(iso: string) {
  const d = new Date(iso);
  const days = Math.floor((new Date().setHours(24, 0, 0, 0) - d.getTime()) / 864e5);
  if (days <= 0) return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  if (days === 1) return "Yesterday";
  if (days < 7) return d.toLocaleDateString("en-GB", { weekday: "long" });
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export function ConversationLinks({ items, limit }: { items: Conversation[]; limit?: number }) {
  return (
    <ul className="divide-y-2 divide-line rounded-[24px] border-2 border-line" data-testid="conversation-list">
      {items.slice(0, limit).map((c) => (
        <li key={c.id}>
          <Link href={`/chat/?c=${c.id}`} className="group flex min-h-14 items-center gap-3 px-4 py-3 transition-colors first:rounded-t-[22px] last:rounded-b-[22px] hover:bg-lav">
            <MessageCircle className="size-4 shrink-0 text-purple-deep" aria-hidden />
            <span className="min-w-0 flex-1 truncate font-semibold">{c.title ?? "New conversation"}</span>
            <span className="shrink-0 text-[0.8125rem] text-ink-3">{relTime(c.updated_at)}</span>
            <ArrowRight className="size-4 shrink-0 text-ink-3 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Recent conversations, or an honest empty or locked state. */
export function RecentChats({ data, limit = 5 }: { data: ReturnType<typeof useChatData>; limit?: number }) {
  const { conversations, failed, access } = data;
  if (failed) return <p className="rounded-[24px] bg-lav p-5 text-ink-2">We couldn&apos;t load your conversations right now.</p>;
  if (!conversations) return <div className="h-40 animate-pulse rounded-[24px] bg-lav" aria-hidden />;
  if (!conversations.length)
    return access ? (
      <Empty title="No conversations yet" who="moon">
        <Link href="/chat/" className="font-semibold text-purple-deep underline">
          Start your first one
        </Link>{" "}
        and it&apos;ll show up here, on every device you sign in on.
      </Empty>
    ) : (
      <Empty title="No conversations yet" who="moon">
        MIMO chat is in private testing. When it opens to your account, your conversations will show up here.
      </Empty>
    );
  return <ConversationLinks items={conversations} limit={limit} />;
}

/** This month's usage. Testers have no allowance to show, so we say exactly what limits apply instead. */
export function UsagePanel({ data }: { data: ReturnType<typeof useChatData> }) {
  const { usage, failed, access } = data;
  const tokens = usage ? usage.input_tokens + usage.output_tokens : null;
  return (
    <div className="rounded-[24px] bg-lav p-5" data-testid="usage-panel">
      <dl className="grid grid-cols-3 gap-4">
        <Stat label="Conversations" value={usage?.conversations} failed={failed} />
        <Stat label="Messages" value={usage?.messages} failed={failed} />
        <Stat label="Tokens" value={tokens ?? undefined} failed={failed} />
      </dl>
      <p className="mt-4 text-[0.9375rem] text-ink-2">
        {failed
          ? "We couldn't load your usage right now."
          : access
            ? "This month so far. You're a tester, so there's no monthly allowance yet: chats are limited to a few messages a minute, and MIMO pauses for everyone if a shared daily safety budget runs out."
            : "This month so far. MIMO chat is in private testing, so there's nothing to use yet. Allowances will show here when it opens."}
      </p>
    </div>
  );
}

function Stat({ label, value, failed }: { label: string; value?: number; failed: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-[0.875rem] text-ink-3">{label}</dt>
      <dd className={`mt-1 font-display text-[1.5rem] leading-none font-bold sm:text-[1.75rem] ${value === undefined ? "text-ink-3" : ""}`} data-testid={`usage-${label.toLowerCase()}`}>
        {value === undefined ? (failed ? "—" : "…") : fmt(value)}
      </dd>
    </div>
  );
}
