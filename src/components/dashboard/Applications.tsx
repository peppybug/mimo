"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronDown, LoaderCircle, Send, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Alert } from "@/components/auth/ui";
import { Button, ButtonLink } from "@/components/ui/Button";
import {
  APP_COLUMNS,
  OPEN_STATUSES,
  PROGRAMMES,
  STATUSES,
  answerRows,
  explain,
  fmtDateTime,
  type Application,
  type Message,
} from "@/lib/impact";
import { mailto, SITE } from "@/lib/site";
import { supabase } from "@/lib/supabase";
import { Block, DashHeader, Empty, Tag } from "./ui";

/** The applicant's own MIMO Impact applications. Row-level security returns only theirs. */
export function Applications() {
  const { user } = useAuth();
  const [apps, setApps] = useState<Application[] | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState(false);

  const [tick, setTick] = useState(0);
  const load = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    if (!user) return;
    let alive = true;
    (async () => {
      const sb = supabase();
      const a = await sb.from("impact_applications").select(APP_COLUMNS).eq("user_id", user.id).order("created_at", { ascending: false });
      const ids = (a.data ?? []).map((x) => x.id as string);
      const m = ids.length
        ? await sb.from("impact_messages").select("id, application_id, author, body, created_at").in("application_id", ids).order("created_at")
        : { data: [], error: null };
      if (!alive) return;
      if (a.error || m.error) return setError(true);
      setError(false);
      setApps(a.data as Application[]);
      setMessages(m.data as Message[]);
    })();
    return () => {
      alive = false;
    };
  }, [user, tick]);

  return (
    <div className="space-y-12">
      <DashHeader eyebrow="MIMO Impact" title="My applications">
        Applications to MIMO for Good and MIMO Grants. Only you and MIMO&apos;s reviewers can see them.
      </DashHeader>

      {error && (
        <Alert>
          We couldn&apos;t load your applications.{" "}
          <button type="button" onClick={load} className="font-semibold underline underline-offset-4">
            Try again
          </button>
        </Alert>
      )}

      {apps === null && !error ? (
        <div className="grid min-h-32 place-items-center" role="status">
          <LoaderCircle className="size-6 animate-spin text-purple-strong motion-reduce:animate-none" aria-hidden />
          <span className="sr-only">Loading…</span>
        </div>
      ) : apps && apps.length === 0 ? (
        <Empty who="bean" mood="happy" title="No applications yet" action={<ButtonLink href="/impact/" variant="ink">About MIMO Impact</ButtonLink>}>
          When you apply to MIMO for Good or MIMO Grants, you can follow your application here.
        </Empty>
      ) : (
        <ul className="space-y-5">
          {apps?.map((a) => (
            <li key={a.id}>
              <Card app={a} messages={messages.filter((m) => m.application_id === a.id)} onChange={load} />
            </li>
          ))}
        </ul>
      )}

      <Block title="Need to reach us?" intro="We don't send application emails yet, so check back here for updates.">
        <p className="text-ink-2">
          Email <a className="font-semibold text-purple-deep underline underline-offset-4" href={mailto("MIMO Impact application")}>{SITE.email}</a> and
          include your reference. You can also reply to us from an open application above.
        </p>
      </Block>
    </div>
  );
}

function Card({ app, messages, onChange }: { app: Application; messages: Message[]; onChange: () => void }) {
  const [open, setOpen] = useState(app.status === "more_info");
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState<"reply" | "withdraw" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const s = STATUSES[app.status];
  const isOpen = OPEN_STATUSES.includes(app.status);
  const p = PROGRAMMES[app.programme];

  const send = async () => {
    if (!reply.trim()) return;
    setBusy("reply");
    setProblem(null);
    const { error } = await supabase().rpc("impact_reply", { p_application: app.id, p_body: reply });
    setBusy(null);
    if (error) return setProblem(explain(error.message).text);
    setReply("");
    onChange();
  };
  const withdraw = async () => {
    setBusy("withdraw");
    setProblem(null);
    const { error } = await supabase().rpc("impact_withdraw", { p_application: app.id });
    setBusy(null);
    if (error) return setProblem(explain(error.message).text);
    onChange();
  };

  return (
    <article className={`rounded-[28px] border-2 p-5 sm:p-6 ${app.status === "more_info" ? "border-purple-strong" : "border-line"}`} aria-labelledby={`app-${app.id}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[0.875rem] font-semibold text-ink-3">
            {app.reference} · {p.name}
          </p>
          <h2 id={`app-${app.id}`} className="mt-1 text-[1.25rem] leading-tight font-bold break-words">
            {app.title}
          </h2>
          <p className="mt-1 text-[0.875rem] text-ink-3">Submitted {fmtDateTime(app.created_at)}</p>
        </div>
        <Tag tone={s.tone}>{s.label}</Tag>
      </div>
      <p className="mt-4 text-ink-2">{s.applicant}</p>

      {messages.length > 0 && (
        <div className="mt-5 space-y-3">
          <p className="font-display text-[0.875rem] font-bold">Messages</p>
          {messages.map((m) => (
            <div key={m.id} className={`rounded-2xl px-4 py-3 ${m.author === "mimo" ? "mr-6 bg-lav" : "ml-6 bg-[#f4ffd1]"}`}>
              <p className="text-[0.8125rem] font-semibold text-ink-3">
                {m.author === "mimo" ? "MIMO" : "You"} · {fmtDateTime(m.created_at)}
              </p>
              <p className="mt-1 break-words whitespace-pre-wrap">{m.body}</p>
            </div>
          ))}
        </div>
      )}

      {isOpen && (
        <div className="mt-5">
          <label htmlFor={`reply-${app.id}`} className="font-display text-[0.875rem] font-bold">
            {app.status === "more_info" ? "Your answer" : "Add something to your application"}
          </label>
          <textarea
            id={`reply-${app.id}`}
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            maxLength={2000}
            rows={3}
            className="mt-2 block w-full rounded-2xl border-2 border-line bg-white px-4 py-3 leading-relaxed hover:border-lav-3 focus:border-purple-strong focus:outline-none"
          />
          <Button variant="ink" className="mt-3" onClick={send} disabled={!reply.trim() || busy !== null} aria-busy={busy === "reply" || undefined}>
            {busy === "reply" ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Send className="size-4" aria-hidden />} Send to MIMO
          </Button>
        </div>
      )}

      <Alert className="mt-4">{problem}</Alert>

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="mt-5 inline-flex min-h-11 items-center gap-1.5 font-display text-[0.875rem] font-semibold text-purple-deep"
      >
        <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden /> {open ? "Hide" : "Show"} my answers
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <dl className="mt-3 space-y-3 rounded-2xl bg-lav p-4">
              <Row label="Contact" value={`${app.contact_name} · ${app.contact_email}`} />
              <Row label="Country" value={app.country} />
              {answerRows(app.programme, app.answers)
                .filter((r) => r.key !== "contact_name" && r.key !== "country")
                .map((r) => (
                  <Row key={r.key} label={r.label} value={r.value} />
                ))}
            </dl>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-4 border-t-2 border-line pt-4">
        {confirmWithdraw ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-[0.9375rem]">Withdraw and delete this application? This can&apos;t be undone.</p>
            <Button variant="ink" onClick={withdraw} disabled={busy !== null}>
              {busy === "withdraw" && <LoaderCircle className="size-4 animate-spin" aria-hidden />} Yes, withdraw
            </Button>
            <Button variant="ghost" onClick={() => setConfirmWithdraw(false)}>
              Keep it
            </Button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmWithdraw(true)}
            className="inline-flex min-h-11 items-center gap-1.5 font-display text-[0.875rem] font-semibold text-ink-3 hover:text-[#b42318]"
          >
            <Trash2 className="size-4" aria-hidden /> {isOpen ? "Withdraw application" : "Delete application"}
          </button>
        )}
      </div>
    </article>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[0.8125rem] font-semibold text-ink-3">{label}</dt>
      <dd className="mt-0.5 break-words whitespace-pre-wrap">{value}</dd>
    </div>
  );
}
