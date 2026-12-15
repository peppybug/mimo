"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, LoaderCircle, Search, Star } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Alert } from "@/components/auth/ui";
import { Button } from "@/components/ui/Button";
import {
  APP_COLUMNS,
  PROGRAMMES,
  REVIEW_LABEL,
  STATUSES,
  answerRows,
  explain,
  fmtDateTime,
  type Application,
  type Message,
  type Programme,
  type ReviewEvent,
  type Status,
} from "@/lib/impact";
import { supabase } from "@/lib/supabase";
import { DashHeader, Empty, Tag } from "./ui";

/*
 * The MIMO Impact reviewer interface. What a reviewer can read and do is decided by the database: row-level
 * security returns other people's applications only to reviewers, and every change goes through impact_review(),
 * which checks the caller is a reviewer. This page only asks is_impact_reviewer() to decide what to show.
 */

type Shortlist = Record<string, boolean>;
const STATUS_ORDER: Status[] = ["submitted", "under_review", "more_info", "approved", "rejected"];

export function Reviews() {
  const [reviewer, setReviewer] = useState<boolean | null>(null);

  useEffect(() => {
    supabase()
      .rpc("is_impact_reviewer")
      .then(({ data, error }) => setReviewer(!error && data === true));
  }, []);

  if (reviewer === null) return <Spin />;
  if (!reviewer)
    return (
      <div className="space-y-10">
        <DashHeader eyebrow="MIMO Impact" title="Reviews" />
        <Empty who="pebble" title="This page is for MIMO Impact reviewers">
          Your account doesn&apos;t have reviewer access. Looking for your own applications? They&apos;re under My applications.
        </Empty>
      </div>
    );
  return <Board />;
}

function Board() {
  const [apps, setApps] = useState<Application[] | null>(null);
  const [shortlist, setShortlist] = useState<Shortlist>({});
  const [error, setError] = useState(false);
  const [programme, setProgramme] = useState<Programme | "all">("all");
  const [status, setStatus] = useState<Status | "open" | "all">("open");
  const [onlyShortlisted, setOnlyShortlisted] = useState(false);
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<string | null>(null);

  const [tick, setTick] = useState(0);
  const load = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    let alive = true;
    const sb = supabase();
    Promise.all([
      sb.from("impact_applications").select(APP_COLUMNS).order("created_at", { ascending: false }),
      sb.from("impact_reviews").select("application_id, shortlisted"),
    ]).then(([a, r]) => {
      if (!alive) return;
      if (a.error || r.error) setError(true);
      else {
        setError(false);
        setApps(a.data as Application[]);
        setShortlist(Object.fromEntries((r.data ?? []).map((x) => [x.application_id, x.shortlisted])));
      }
    });
    return () => {
      alive = false;
    };
  }, [tick]);


  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const a of apps ?? []) if (programme === "all" || a.programme === programme) c[a.status] = (c[a.status] ?? 0) + 1;
    return c;
  }, [apps, programme]);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (apps ?? []).filter(
      (a) =>
        (programme === "all" || a.programme === programme) &&
        (status === "all" || (status === "open" ? ["submitted", "under_review", "more_info"].includes(a.status) : a.status === status)) &&
        (!onlyShortlisted || shortlist[a.id]) &&
        (!needle || a.reference.toLowerCase().includes(needle) || a.title.toLowerCase().includes(needle) || a.contact_name.toLowerCase().includes(needle)),
    );
  }, [apps, programme, status, onlyShortlisted, shortlist, q]);

  const current = apps?.find((a) => a.id === selected) ?? null;
  if (current)
    return (
      <Detail
        app={current}
        shortlisted={Boolean(shortlist[current.id])}
        onBack={() => setSelected(null)}
        onChange={load}
      />
    );

  return (
    <div className="space-y-8">
      <DashHeader eyebrow="MIMO Impact" title="Reviews">
        Every application, for reviewers only. Nothing here is decided automatically: each status change is yours, and
        it&apos;s logged.
      </DashHeader>

      {error && (
        <Alert>
          We couldn&apos;t load applications.{" "}
          <button type="button" onClick={load} className="font-semibold underline underline-offset-4">
            Try again
          </button>
        </Alert>
      )}

      <div className="space-y-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Programme">
          {(["all", "for_good", "grants"] as const).map((p) => (
            <Chip key={p} on={programme === p} onClick={() => setProgramme(p)}>
              {p === "all" ? "All programmes" : PROGRAMMES[p].name}
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Status">
          <Chip on={status === "open"} onClick={() => setStatus("open")}>
            Needs attention ({(counts.submitted ?? 0) + (counts.under_review ?? 0) + (counts.more_info ?? 0)})
          </Chip>
          {STATUS_ORDER.map((s) => (
            <Chip key={s} on={status === s} onClick={() => setStatus(s)}>
              {REVIEW_LABEL[s]} ({counts[s] ?? 0})
            </Chip>
          ))}
          <Chip on={status === "all"} onClick={() => setStatus("all")}>
            All
          </Chip>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="relative block flex-1">
            <span className="sr-only">Search by reference, name or title</span>
            <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-3" aria-hidden />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search reference, name or title"
              className="h-12 w-full rounded-2xl border-2 border-line bg-white pr-4 pl-10 hover:border-lav-3 focus:border-purple-strong focus:outline-none"
            />
          </label>
          <label className="inline-flex min-h-12 cursor-pointer items-center gap-2 font-display text-[0.875rem] font-semibold">
            <input type="checkbox" checked={onlyShortlisted} onChange={(e) => setOnlyShortlisted(e.target.checked)} className="size-5 accent-[#8055e8]" />
            Shortlisted only
          </label>
        </div>
      </div>

      {apps === null && !error ? (
        <Spin />
      ) : list.length === 0 ? (
        <Empty who="moon" title="No applications here">
          Try another filter.
        </Empty>
      ) : (
        <ul className="divide-y-2 divide-line rounded-[28px] border-2 border-line">
          {list.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                onClick={() => {
                  setSelected(a.id);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="flex w-full flex-col gap-2 px-5 py-4 text-left transition-colors first:rounded-t-[26px] last:rounded-b-[26px] hover:bg-lav sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="min-w-0">
                  <span className="flex items-center gap-2 font-mono text-[0.8125rem] font-semibold text-ink-3">
                    {a.reference} · {PROGRAMMES[a.programme].short}
                    {shortlist[a.id] && <Star className="size-3.5 fill-current text-purple-strong" aria-label="Shortlisted" />}
                  </span>
                  <span className="mt-0.5 block font-semibold break-words">{a.title}</span>
                  <span className="block text-[0.875rem] text-ink-3">
                    {a.contact_name} · {a.country} · {fmtDateTime(a.created_at)}
                  </span>
                </span>
                <Tag tone={STATUSES[a.status].tone}>{REVIEW_LABEL[a.status]}</Tag>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Detail({ app, shortlisted, onBack, onChange }: { app: Application; shortlisted: boolean; onBack: () => void; onChange: () => void }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [events, setEvents] = useState<ReviewEvent[]>([]);
  const [message, setMessage] = useState("");
  const [note, setNote] = useState("");
  const [pending, setPending] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const own = app.user_id === user?.id;

  const [threadTick, setThreadTick] = useState(0);
  const loadThread = useCallback(() => setThreadTick((t) => t + 1), []);

  useEffect(() => {
    let alive = true;
    const sb = supabase();
    Promise.all([
      sb.from("impact_messages").select("id, application_id, author, body, created_at").eq("application_id", app.id).order("created_at"),
      sb.from("impact_events").select("id, application_id, actor, kind, from_status, to_status, note, created_at").eq("application_id", app.id).order("created_at", { ascending: false }),
    ]).then(([m, e]) => {
      if (!alive) return;
      if (!m.error) setMessages(m.data as Message[]);
      if (!e.error) setEvents(e.data as ReviewEvent[]);
    });
    return () => {
      alive = false;
    };
  }, [app.id, threadTick]);

  const act = async (args: { p_status?: Status; p_shortlisted?: boolean; p_note?: string; p_message?: string }, done: string) => {
    setBusy(true);
    setProblem(null);
    setSaved(null);
    const { error } = await supabase().rpc("impact_review", { p_application: app.id, ...args });
    setBusy(false);
    if (error) return setProblem(explain(error.message).text);
    setSaved(done);
    setPending(null);
    if (args.p_message) setMessage("");
    if (args.p_note) setNote("");
    loadThread();
    onChange();
  };

  const who = (actor: string | null) => (actor === null ? "A former reviewer" : actor === user?.id ? "You" : actor === app.user_id ? "Applicant" : "Another reviewer");

  return (
    <div className="space-y-8">
      <button type="button" onClick={onBack} className="inline-flex min-h-11 items-center gap-1.5 font-display text-[0.875rem] font-semibold text-ink-2 hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> All applications
      </button>

      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="font-mono text-[0.875rem] font-semibold text-ink-3">
            {app.reference} · {PROGRAMMES[app.programme].name}
          </p>
          <h1 className="mt-1 text-[clamp(1.6rem,3.6vw,2.25rem)] leading-tight font-extrabold break-words">{app.title}</h1>
          <p className="mt-1 text-ink-3">Submitted {fmtDateTime(app.created_at)}</p>
        </div>
        <div className="flex items-center gap-2">
          {shortlisted && <Tag tone="ink">Shortlisted</Tag>}
          <Tag tone={STATUSES[app.status].tone}>{REVIEW_LABEL[app.status]}</Tag>
        </div>
      </header>

      {own && <Alert tone="info">This is your own application, so you can read it but not review it.</Alert>}

      <section aria-labelledby="ans" className="rounded-[28px] bg-lav p-5 sm:p-6">
        <h2 id="ans" className="font-display text-[1.125rem] font-bold">
          Application
        </h2>
        <dl className="mt-4 grid gap-4">
          <Row label="Contact" value={`${app.contact_name} · ${app.contact_email}`} />
          <Row label="Country" value={app.country} />
          {answerRows(app.programme, app.answers)
            .filter((r) => r.key !== "contact_name" && r.key !== "country")
            .map((r) => (
              <Row key={r.key} label={r.label} value={r.value} link={r.key === "links" || r.key === "website"} />
            ))}
        </dl>
      </section>

      {!own && (
        <section aria-labelledby="act" className="rounded-[28px] border-2 border-line p-5 sm:p-6">
          <h2 id="act" className="font-display text-[1.125rem] font-bold">
            Review
          </h2>

          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" disabled={busy} onClick={() => act({ p_shortlisted: !shortlisted }, shortlisted ? "Removed from shortlist." : "Shortlisted.")}>
              <Star className={`size-4 ${shortlisted ? "fill-current text-purple-strong" : ""}`} aria-hidden /> {shortlisted ? "Remove from shortlist" : "Shortlist"}
            </Button>
            {app.status !== "under_review" && (
              <Button variant="outline" disabled={busy} onClick={() => act({ p_status: "under_review" }, "Marked as under review.")}>
                Mark under review
              </Button>
            )}
          </div>

          <div className="mt-6">
            <label htmlFor="msg" className="font-display text-[0.875rem] font-bold">
              Message to the applicant
            </label>
            <p className="text-[0.875rem] text-ink-3">The applicant sees this on their applications page. No email is sent: if it matters, email them too.</p>
            <textarea id="msg" value={message} onChange={(e) => setMessage(e.target.value)} maxLength={2000} rows={3} className={area} />
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="ink" disabled={busy || !message.trim()} onClick={() => act({ p_message: message }, "Message sent to the applicant's page.")}>
                Send message
              </Button>
              <Button variant="outline" disabled={busy || !message.trim()} onClick={() => act({ p_status: "more_info", p_message: message }, "More information requested.")}>
                Send as a request for more information
              </Button>
            </div>
          </div>

          <div className="mt-6 border-t-2 border-line pt-6">
            <p className="font-display text-[0.875rem] font-bold">Decision</p>
            <p className="text-[0.875rem] text-ink-3">
              A decision only records the outcome. Approving doesn&apos;t give a plan, money or anything else: agree the support
              with the applicant separately. You can add a message above first.
            </p>
            {pending ? (
              <div className="mt-3 rounded-2xl bg-lav p-4">
                <p className="font-semibold">
                  {pending === "approved" ? "Approve" : "Reject"} {app.reference}? The applicant will see &ldquo;{STATUSES[pending].label}&rdquo;.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    variant={pending === "approved" ? "lime" : "ink"}
                    disabled={busy}
                    onClick={() => act({ p_status: pending, p_message: message.trim() || undefined }, pending === "approved" ? "Approved." : "Rejected.")}
                  >
                    {busy && <LoaderCircle className="size-4 animate-spin" aria-hidden />} Yes, {pending === "approved" ? "approve" : "reject"}
                    {message.trim() ? " and send message" : ""}
                  </Button>
                  <Button variant="ghost" onClick={() => setPending(null)}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                <Button variant="lime" disabled={busy || app.status === "approved"} onClick={() => setPending("approved")}>
                  Approve
                </Button>
                <Button variant="outline" disabled={busy || app.status === "rejected"} onClick={() => setPending("rejected")}>
                  Reject
                </Button>
              </div>
            )}
          </div>

          <div className="mt-6 border-t-2 border-line pt-6">
            <label htmlFor="note" className="font-display text-[0.875rem] font-bold">
              Internal note
            </label>
            <p className="text-[0.875rem] text-ink-3">Only reviewers see notes. Keep them factual: applicants can ask for their data.</p>
            <textarea id="note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} rows={3} className={area} />
            <Button variant="outline" className="mt-3" disabled={busy || !note.trim()} onClick={() => act({ p_note: note }, "Note saved.")}>
              Save note
            </Button>
          </div>

          <Alert className="mt-5">{problem}</Alert>
          <Alert tone="success" className="mt-5">
            {saved}
          </Alert>
        </section>
      )}

      <section aria-labelledby="thread">
        <h2 id="thread" className="font-display text-[1.125rem] font-bold">
          Messages
        </h2>
        {messages.length === 0 ? (
          <p className="mt-2 text-ink-3">No messages yet.</p>
        ) : (
          <div className="mt-3 space-y-3">
            {messages.map((m) => (
              <div key={m.id} className={`rounded-2xl px-4 py-3 ${m.author === "mimo" ? "mr-6 bg-lav" : "ml-6 bg-[#f4ffd1]"}`}>
                <p className="text-[0.8125rem] font-semibold text-ink-3">
                  {m.author === "mimo" ? "MIMO" : "Applicant"} · {fmtDateTime(m.created_at)}
                </p>
                <p className="mt-1 break-words whitespace-pre-wrap">{m.body}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="hist">
        <h2 id="hist" className="font-display text-[1.125rem] font-bold">
          History
        </h2>
        <ol className="mt-3 space-y-2 border-l-2 border-line pl-4">
          {events.map((e) => (
            <li key={e.id} className="text-[0.9375rem]">
              <span className="text-ink-3">{fmtDateTime(e.created_at)} · </span>
              <span className="font-semibold">{who(e.actor)}</span>{" "}
              {e.kind === "submitted" && "submitted the application"}
              {e.kind === "status" && (
                <>
                  changed the status from {REVIEW_LABEL[e.from_status ?? "submitted"]} to <strong>{REVIEW_LABEL[e.to_status ?? "submitted"]}</strong>
                </>
              )}
              {e.kind === "shortlist" && (e.note === "added" ? "added it to the shortlist" : "removed it from the shortlist")}
              {e.kind === "message" && "sent a message to the applicant"}
              {e.kind === "applicant_reply" && "replied"}
              {e.kind === "note" && (
                <>
                  added a note: <span className="break-words whitespace-pre-wrap text-ink-2">{e.note}</span>
                </>
              )}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

const area = "mt-2 block w-full rounded-2xl border-2 border-line bg-white px-4 py-3 leading-relaxed hover:border-lav-3 focus:border-purple-strong focus:outline-none";

function Row({ label, value, link }: { label: string; value: string; link?: boolean }) {
  return (
    <div>
      <dt className="text-[0.8125rem] font-semibold text-ink-3">{label}</dt>
      <dd className="mt-0.5 break-words whitespace-pre-wrap">
        {link
          ? value.split(/\s*\n\s*/).map((u) => (
              <a key={u} href={u} target="_blank" rel="noopener noreferrer nofollow" className="block font-semibold text-purple-deep underline underline-offset-2">
                {u}
              </a>
            ))
          : value}
      </dd>
    </div>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`min-h-10 rounded-full px-4 font-display text-[0.8125rem] font-semibold transition-colors ${on ? "bg-ink text-white" : "border-2 border-line text-ink-2 hover:bg-lav"}`}
    >
      {children}
    </button>
  );
}

function Spin() {
  return (
    <div className="grid min-h-32 place-items-center" role="status">
      <LoaderCircle className="size-6 animate-spin text-purple-strong motion-reduce:animate-none" aria-hidden />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
