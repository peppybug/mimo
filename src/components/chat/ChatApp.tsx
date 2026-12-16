"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUp, Check, ChevronDown, Copy, FileText, Image as ImageIcon, Loader2, Menu, MessageSquarePlus, MoreHorizontal, Paperclip, Pencil, RotateCw, Square, Trash2, X,
} from "lucide-react";
import { nameFor, useAuth } from "@/components/auth/AuthProvider";
import { Loading, NotConfigured } from "@/components/auth/ui";
import { Creature } from "@/components/mascot/Creature";
import type { CreatureId } from "@/components/mascot/creatures";
import { ButtonLink } from "@/components/ui/Button";
import { authCode } from "@/lib/auth/errors";
import {
  ACCEPT, ChatError, deleteConversation, listConversations, loadAttachments, loadMessages, MAX_FILE_BYTES, modelName, renameConversation,
  signedUrls, streamReply, toolUses, uploadFile, type Attachment, type ChatMessage, type Conversation, type ToolUse,
} from "@/lib/chat";
import { ASK_TIPS } from "@/lib/guide";
import { readPrefs } from "@/lib/preferences";
import { supabase } from "@/lib/supabase";
import { Markdown } from "./Markdown";

/* ================================================================= guard */

export function ChatApp() {
  const { status, user, profile, profileStatus, deliberate, signOut } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (status === "signedOut" && !deliberate) router.replace(`/signin/?next=${encodeURIComponent(pathname)}&notice=session-expired`);
  }, [status, deliberate, router, pathname]);

  // Same server re-check as the dashboard: a revoked session is signed out here.
  useEffect(() => {
    if (status !== "signedIn") return;
    supabase()
      .auth.getUser()
      .then(({ error }) => {
        if (error && (error.status === 401 || error.status === 403 || authCode(error) === "user_not_found")) signOut("local");
      });
  }, [status, signOut]);

  if (status === "unconfigured") return <NotConfigured />;
  if (status !== "signedIn" || !user || profileStatus === "loading" || profileStatus === "idle") return <Loading label="Opening MIMO…" />;
  if (!profile?.ai_access) return <TestingGate />;
  return <Workspace />;
}

function TestingGate() {
  return (
    <section className="grid min-h-[100dvh] place-items-center px-[max(5vw,16px)] pt-28 pb-16">
      <div className="max-w-[34rem] text-center">
        <Creature id="moon" mood="thinking" label="" className="mx-auto h-24 w-auto animate-bob" />
        <p className="mt-6 inline-flex rounded-full bg-lime px-3 py-1 font-display text-[0.6875rem] font-bold tracking-wide uppercase">Private testing</p>
        <h1 className="mt-4 text-[clamp(1.8rem,4vw,2.5rem)] leading-tight font-extrabold">MIMO chat isn&apos;t open to everyone yet</h1>
        <p className="mt-3 text-ink-2">
          We&apos;re testing it with a small group first. Your account is ready: when the chat opens, it&apos;ll be right here, with your name and crew
          member already in place.
        </p>
        <ButtonLink href="/account/" variant="ink" className="mt-7">
          Back to my dashboard
        </ButtonLink>
      </div>
    </section>
  );
}

/* ================================================================= workspace */

type Draft = { text: string; model: string | null; tools: ToolUse[]; error: { code: string; message: string } | null; stopped: boolean; streaming: boolean };
type Pending = { key: string; file: File; status: "uploading" | "ready" | "error"; attachment?: Attachment; error?: string };

/*
 * Starters. Everyday ones only begin a message (the person adds the letter, the message or the topic), so
 * nothing is sent half-finished; the others send straight away.
 */
const SUGGESTIONS: { label: string; fill?: string; note?: string }[] = [
  { label: "Explain a letter in plain words", fill: "Can you explain this letter in plain, simple words? Here it is:\n\n", note: "Paste the letter. Leave out account numbers and codes" },
  { label: "Help me write a message to my family", fill: "Help me write a short, warm message to my family about " },
  { label: "Does this message look like a scam?", fill: "Does this message look like a scam? Please explain what makes you think so. Here it is:\n\n", note: "Paste the message. Leave out any codes or passwords" },
  { label: "Help me plan a relaxed weekend in Amsterdam" },
  { label: "Explain how compound interest works, simply" },
  { label: "Leg in het Nederlands uit wat een API is" },
];

function Workspace() {
  const { user, profile } = useAuth();
  const params = useSearchParams();
  const router = useRouter();
  const prefs = readPrefs(profile?.preferences);
  const avatar = (profile?.avatar as CreatureId | null) ?? "mimo";

  const [conversations, setConversations] = useState<Conversation[] | null>(null);
  const [listError, setListError] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(params.get("c"));
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingMsgs, setLoadingMsgs] = useState(() => !!params.get("c"));
  const [msgError, setMsgError] = useState<string | null>(null);
  const [files, setFiles] = useState<Record<string, Attachment>>({});
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [draft, setDraft] = useState<Draft | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [pending, setPending] = useState<Pending[]>([]);
  const [drawer, setDrawer] = useState(false);
  const [dragging, setDragging] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const busy = !!draft?.streaming;

  // ---- conversations
  const refreshList = useCallback(async () => {
    try {
      setConversations(await listConversations());
      setListError(false);
    } catch {
      setListError(true);
    }
  }, []);
  useEffect(() => {
    listConversations().then(setConversations, () => setListError(true));
  }, []);

  // ---- follow the URL (sidebar links, back/forward)
  const urlId = params.get("c");
  const [seenUrl, setSeenUrl] = useState(urlId);
  if (urlId !== seenUrl) {
    setSeenUrl(urlId);
    if (urlId !== activeId) setActiveId(urlId);
  }

  // ---- messages of the open conversation
  const hydrateFiles = useCallback(async (msgs: ChatMessage[]) => {
    const ids = [...new Set(msgs.flatMap((m) => m.attachment_ids))];
    if (!ids.length) return;
    const list = await loadAttachments(ids).catch(() => []);
    setFiles((f) => ({ ...f, ...Object.fromEntries(list.map((a) => [a.id, a])) }));
    const urls = await signedUrls(list.filter((a) => a.mime_type.startsWith("image/")).map((a) => a.storage_path)).catch(() => ({}));
    setThumbs((t) => ({ ...t, ...urls }));
  }, []);

  const reload = useCallback(
    async (id: string) => {
      setLoadingMsgs(true);
      setMsgError(null);
      try {
        const msgs = await loadMessages(id);
        setMessages(msgs);
        hydrateFiles(msgs);
      } catch {
        setMsgError("We couldn't load this conversation.");
      } finally {
        setLoadingMsgs(false);
      }
    },
    [hydrateFiles],
  );

  // `loadedFor` is the conversation whose messages are on screen. A conversation created by the first message
  // is already on screen, so opening it neither clears nor reloads anything.
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [shownId, setShownId] = useState(activeId);
  if (activeId !== shownId) {
    setShownId(activeId);
    if (activeId !== loadedFor) {
      setDraft(null);
      setBanner(null);
      setMessages([]);
      setMsgError(null);
      setLoadingMsgs(!!activeId);
      if (!activeId) setLoadedFor(null);
    }
  }
  useEffect(() => {
    if (!activeId || activeId === loadedFor) return;
    let live = true;
    loadMessages(activeId).then(
      (msgs) => {
        if (!live) return;
        setMessages(msgs);
        setLoadedFor(activeId);
        setLoadingMsgs(false);
        hydrateFiles(msgs);
      },
      () => {
        if (!live) return;
        setMsgError("We couldn't load this conversation.");
        setLoadingMsgs(false);
      },
    );
    return () => {
      live = false;
    };
  }, [activeId, loadedFor, hydrateFiles]);

  // ---- keep the newest text in view while it streams (unless the reader scrolled up)
  useEffect(() => {
    const el = scroller.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [messages, draft]);

  function go(id: string | null) {
    abortRef.current?.abort();
    setDrawer(false);
    stick.current = true;
    router.push(id ? `/chat/?c=${id}` : "/chat/");
  }

  // ---- files
  async function addFiles(list: FileList | File[]) {
    const arr = [...list].slice(0, 5 - pending.length);
    for (const file of arr) {
      const key = crypto.randomUUID();
      if (file.size > MAX_FILE_BYTES) {
        setPending((p) => [...p, { key, file, status: "error", error: "Larger than 10 MB" }]);
        continue;
      }
      setPending((p) => [...p, { key, file, status: "uploading" }]);
      uploadFile(user!.id, file).then(
        (attachment) => {
          setPending((p) => p.map((x) => (x.key === key ? { ...x, status: "ready", attachment } : x)));
          setFiles((f) => ({ ...f, [attachment.id]: attachment }));
          if (file.type.startsWith("image/")) setThumbs((t) => ({ ...t, [attachment.storage_path]: URL.createObjectURL(file) }));
        },
        (e: Error) => setPending((p) => p.map((x) => (x.key === key ? { ...x, status: "error", error: e.message } : x))),
      );
    }
  }

  // ---- sending
  async function run(body: Parameters<typeof streamReply>[0], restore?: { text: string; pending: Pending[] }) {
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setBanner(null);
    setDraft({ text: "", model: null, tools: [], error: null, stopped: false, streaming: true });
    stick.current = true;
    let started = false;
    let acc = "";
    let tools: ToolUse[] = [];
    let convId = body.conversation_id ?? null;
    try {
      await streamReply(
        body,
        {
          meta: (d) => {
            started = true;
            if (!convId) {
              convId = d.conversation_id;
              setLoadedFor(d.conversation_id);
              setShownId(d.conversation_id);
              setActiveId(d.conversation_id);
              window.history.replaceState(null, "", `${window.location.pathname}?c=${d.conversation_id}`);
              setConversations((c) => [{ id: d.conversation_id, title: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() }, ...(c ?? [])]);
            }
            setMessages((m) => m.map((x) => (x.id === "pending-user" ? { ...x, id: d.user_message_id } : x)));
          },
          model: (d) => setDraft((x) => x && { ...x, model: d.id }),
          tool: (d) => {
            tools = tools.some((t) => t.id === d.id) ? tools.map((t) => (t.id === d.id ? { ...t, ...d } : t)) : [...tools, d];
            const list = tools;
            setDraft((x) => x && { ...x, tools: list });
          },
          delta: (d) => {
            acc += d.text;
            const t = acc;
            setDraft((x) => x && { ...x, text: t });
          },
          done: (d) => {
            const reply = acc;
            setDraft(null);
            setMessages((m) => [
              ...m,
              {
                id: d.message_id ?? crypto.randomUUID(), role: "assistant", text: reply, status: "complete",
                error_code: d.stop === "refusal" ? "refusal" : d.stop === "length" ? "length" : null,
                model: d.model, attachment_ids: [], created_at: new Date().toISOString(),
                steps: tools.length ? [{ model: d.model, text: "", results: tools.map((t) => ({ callId: t.id, name: t.name, label: t.label, isError: t.status === "failed" })) }] : [],
              },
            ]);
            setConversations((c) => {
              if (!c) return c;
              const me = c.find((x) => x.id === convId);
              return me ? [{ ...me, updated_at: new Date().toISOString() }, ...c.filter((x) => x.id !== convId)] : c;
            });
          },
          title: (d) => setConversations((c) => c?.map((x) => (x.id === convId ? { ...x, title: d.title } : x)) ?? c),
          error: (d) => setDraft((x) => x && { ...x, streaming: false, error: d }),
        },
        ctrl.signal,
      );
      setDraft((x) => (x?.streaming ? { ...x, streaming: false } : x));
    } catch (e) {
      if (ctrl.signal.aborted) {
        setDraft((x) => x && { ...x, streaming: false, stopped: true });
        // The server saves what it had; pick up its copy so ids line up.
        if (convId) setTimeout(() => (reload(convId!).then(() => setDraft(null)), refreshList()), 900);
        return;
      }
      const err = e instanceof ChatError ? e : new ChatError("server", "Something went wrong. Please try again.");
      if (!started) {
        // Nothing was saved: take the message back into the composer.
        setDraft(null);
        setMessages((m) => m.filter((x) => x.id !== "pending-user"));
        if (restore) {
          setText(restore.text);
          setPending(restore.pending);
        }
        setBanner(err.message);
      } else setDraft((x) => x && { ...x, streaming: false, error: { code: err.code, message: err.message } });
    } finally {
      if (abortRef.current === ctrl) abortRef.current = null;
    }
  }

  async function send(e?: FormEvent, preset?: string) {
    e?.preventDefault();
    if (busy) return;
    const value = (preset ?? text).trim();
    if (pending.some((p) => p.status === "uploading")) return setBanner("Wait for your files to finish uploading.");
    const ready = pending.filter((p) => p.status === "ready" && p.attachment);
    if (!value && !ready.length) return;
    const restore = { text, pending };
    const ids = ready.map((p) => p.attachment!.id);
    setText("");
    setPending([]);
    setMessages((m) => [
      ...m.filter((x) => !(x.role === "assistant" && x.status !== "complete" && x === m[m.length - 1])),
      { id: "pending-user", role: "user", text: value, status: "complete", error_code: null, model: null, attachment_ids: ids, steps: [], created_at: new Date().toISOString() },
    ]);
    await run({ conversation_id: activeId ?? undefined, text: value, attachment_ids: ids }, restore);
    inputRef.current?.focus();
  }

  function retry() {
    if (!activeId || busy) return;
    setMessages((m) => (m.length && m[m.length - 1].role === "assistant" && m[m.length - 1].status !== "complete" ? m.slice(0, -1) : m));
    setDraft(null);
    run({ conversation_id: activeId, retry: true });
  }

  const last = messages[messages.length - 1];
  const canRetryLast = !busy && !draft && last?.role === "assistant" && last.status !== "complete";
  const lastIsUnanswered = !busy && !draft && last?.role === "user" && !loadingMsgs;
  const active = conversations?.find((c) => c.id === activeId);
  const name = nameFor(user, profile);

  return (
    <div
      data-chat-app
      className="fixed inset-x-0 top-[72px] bottom-0 flex bg-white"
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          setDragging(true);
        }
      }}
      onDragLeave={(e) => e.currentTarget === e.target && setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
      }}
    >
      {/* ---------- conversation list: column on desktop, drawer on phones */}
      <AnimatePresence>
        {drawer && (
          <motion.div className="fixed inset-0 top-[72px] z-30 bg-ink/30 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)} />
        )}
      </AnimatePresence>
      <aside
        className={`fixed top-[72px] bottom-0 left-0 z-40 flex w-[min(86vw,300px)] flex-col border-r-2 border-line bg-lav transition-transform duration-300 ease-[var(--ease-out)] lg:static lg:z-auto lg:w-[280px] lg:translate-x-0 ${
          drawer ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-label="Conversations"
      >
        <div className="flex items-center gap-2 p-3">
          <button
            type="button"
            onClick={() => go(null)}
            className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-lime font-display text-[0.9375rem] font-semibold transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
          >
            <MessageSquarePlus className="size-[1.125rem]" aria-hidden /> New chat
          </button>
          <button type="button" onClick={() => setDrawer(false)} className="grid size-12 place-items-center rounded-full hover:bg-lav-2 lg:hidden" aria-label="Close conversations">
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <ConversationList items={conversations} error={listError} activeId={activeId} onOpen={go} onChanged={refreshList} onDeleted={(id) => {
          setConversations((c) => c?.filter((x) => x.id !== id) ?? c);
          if (id === activeId) go(null);
        }} />
        <div className="border-t-2 border-line p-3">
          <Link href="/account/" className="flex items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-lav-2">
            <span className="grid size-10 place-items-center rounded-xl bg-white">
              <Creature id={avatar} mood="happy" label="" className="h-[66%] w-auto" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[0.9375rem] font-semibold">{name}</span>
              <span className="block text-[0.8125rem] text-ink-3">Dashboard</span>
            </span>
          </Link>
        </div>
      </aside>

      {/* ---------- the conversation */}
      <section className="relative flex min-w-0 flex-1 flex-col" aria-label="Conversation">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b-2 border-line px-3 lg:px-6">
          <button type="button" onClick={() => setDrawer(true)} className="grid size-11 place-items-center rounded-full hover:bg-lav lg:hidden" aria-label="Show conversations">
            <Menu className="size-5" aria-hidden />
          </button>
          <h1 className="min-w-0 flex-1 truncate font-display text-[1rem] font-bold" style={{ textWrap: "nowrap" }}>{activeId ? (active?.title ?? "New conversation") : "New conversation"}</h1>
          <span className="hidden items-center gap-1.5 rounded-full bg-lav px-3 py-1 text-[0.75rem] font-semibold text-ink-3 sm:inline-flex">
            <span className="size-1.5 rounded-full bg-lime ring-2 ring-lime/30" aria-hidden /> Testing
          </span>
        </header>

        <div
          ref={scroller}
          onScroll={(e) => {
            const el = e.currentTarget;
            stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
          }}
          className="flex-1 overflow-y-auto overscroll-contain"
          aria-live="off"
        >
          <div className="mx-auto w-full max-w-[760px] px-4 pt-6 pb-8 sm:px-6">
            {!activeId && !messages.length && !draft && <Welcome
                name={name}
                avatar={avatar}
                onPick={(s) => send(undefined, s)}
                onStart={(t) => {
                  setText(t);
                  requestAnimationFrame(() => {
                    const el = inputRef.current;
                    if (!el) return;
                    el.focus();
                    el.setSelectionRange(t.length, t.length);
                    el.style.height = "auto";
                    el.style.height = Math.min(el.scrollHeight, 220) + "px";
                  });
                }}
              />}
            {loadingMsgs && !messages.length && (
              <div className="grid place-items-center py-24" role="status">
                <Loader2 className="size-6 animate-spin text-purple" aria-hidden />
                <span className="sr-only">Loading conversation…</span>
              </div>
            )}
            {msgError && (
              <ErrorCard message={msgError} action={() => activeId && reload(activeId)} actionLabel="Try again" />
            )}
            <ol className="space-y-7">
              {messages.map((m, i) => (
                <MessageItem
                  key={m.id}
                  m={m}
                  files={files}
                  thumbs={thumbs}
                  onRetry={i === messages.length - 1 && canRetryLast ? retry : undefined}
                  track={prefs.mascotFollow}
                />
              ))}
              {draft && <DraftItem draft={draft} onRetry={retry} track={prefs.mascotFollow} />}
            </ol>
            {lastIsUnanswered && (
              <ErrorCard message="This message hasn't been answered." action={retry} actionLabel="Answer it" tone="info" />
            )}
          </div>
        </div>

        {/* ---------- composer */}
        <form onSubmit={send} className="shrink-0 px-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:px-6">
          <div className="mx-auto w-full max-w-[760px]">
            <AnimatePresence>
              {banner && (
                <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="alert" className="mb-2 flex items-start gap-2 rounded-2xl border border-[#fecdca] bg-[#fef3f2] px-4 py-2.5 text-[0.9375rem] text-[#912018]">
                  <span className="flex-1">{banner}</span>
                  <button type="button" onClick={() => setBanner(null)} aria-label="Dismiss" className="-m-1 grid size-8 place-items-center rounded-full hover:bg-white">
                    <X className="size-4" aria-hidden />
                  </button>
                </motion.p>
              )}
            </AnimatePresence>
            <div className={`rounded-[26px] border-2 bg-white p-2 transition-colors focus-within:border-purple ${dragging ? "border-purple bg-lav" : "border-line"}`}>
              {pending.length > 0 && (
                <ul className="flex flex-wrap gap-2 px-1 pt-1 pb-2" aria-label="Files to send">
                  {pending.map((p) => (
                    <li key={p.key} className={`flex max-w-[16rem] items-center gap-2 rounded-xl px-2.5 py-1.5 text-[0.8125rem] ${p.status === "error" ? "bg-[#fef3f2] text-[#912018]" : "bg-lav"}`}>
                      {p.status === "uploading" ? <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden /> : p.file.type.startsWith("image/") ? <ImageIcon className="size-4 shrink-0" aria-hidden /> : <FileText className="size-4 shrink-0" aria-hidden />}
                      <span className="truncate font-semibold">{p.file.name}</span>
                      {p.error && <span className="shrink-0">· {p.error}</span>}
                      <button type="button" onClick={() => setPending((x) => x.filter((y) => y.key !== p.key))} aria-label={`Remove ${p.file.name}`} className="-mr-1 grid size-6 shrink-0 place-items-center rounded-full hover:bg-white">
                        <X className="size-3.5" aria-hidden />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex items-end gap-1.5">
                <label className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-ink-2 transition-colors hover:bg-lav hover:text-ink" title="Attach files">
                  <Paperclip className="size-5" aria-hidden />
                  <span className="sr-only">Attach files</span>
                  <input type="file" multiple accept={ACCEPT} className="sr-only" disabled={pending.length >= 5} onChange={(e) => {
                    if (e.target.files) addFiles(e.target.files);
                    e.target.value = "";
                  }} />
                </label>
                <label htmlFor="chat-input" className="sr-only">
                  Message MIMO
                </label>
                <textarea
                  id="chat-input"
                  ref={inputRef}
                  rows={1}
                  value={text}
                  maxLength={40000}
                  placeholder={dragging ? "Drop files to attach" : "Message MIMO"}
                  onChange={(e) => {
                    setText(e.target.value);
                    e.target.style.height = "auto";
                    e.target.style.height = Math.min(e.target.scrollHeight, 220) + "px";
                  }}
                  onKeyDown={(e: KeyboardEvent<HTMLTextAreaElement>) => {
                    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      send();
                    }
                  }}
                  onPaste={(e) => {
                    if (e.clipboardData.files.length) {
                      e.preventDefault();
                      addFiles(e.clipboardData.files);
                    }
                  }}
                  className="max-h-[220px] min-h-11 flex-1 resize-none bg-transparent px-1 py-2.5 text-[1rem] leading-6 outline-none placeholder:text-ink-3"
                />
                {busy ? (
                  <button type="button" onClick={() => abortRef.current?.abort()} className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-white transition-transform hover:-translate-y-0.5" aria-label="Stop answering">
                    <Square className="size-4 fill-current" aria-hidden />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!text.trim() && !pending.some((p) => p.status === "ready")}
                    className="grid size-11 shrink-0 place-items-center rounded-full bg-lime transition-transform hover:-translate-y-0.5 active:scale-95 disabled:bg-lav-2 disabled:text-ink-3 disabled:hover:translate-y-0"
                    aria-label="Send message"
                  >
                    <ArrowUp className="size-5" strokeWidth={2.5} aria-hidden />
                  </button>
                )}
              </div>
            </div>
            <p className="mt-2 text-center text-[0.75rem] text-ink-3">MIMO can make mistakes. Check important information.</p>
          </div>
        </form>
      </section>
    </div>
  );
}

/* ================================================================= pieces */

function Welcome({ name, onPick, onStart, avatar }: { name: string; onPick: (s: string) => void; onStart: (s: string) => void; avatar: CreatureId }) {
  return (
    <div className="flex min-h-[52vh] flex-col items-center justify-center text-center">
      <div className="relative">
        <Creature id="mimo" mood="hi" track label="" className="h-24 w-auto animate-bob" />
        {avatar !== "mimo" && <Creature id={avatar} mood="happy" label="" className="absolute -right-10 bottom-0 h-12 w-auto" />}
      </div>
      <h2 className="mt-6 text-[clamp(1.6rem,4vw,2.25rem)] leading-tight font-extrabold">Hi {name}! What shall we figure out?</h2>
      <p className="mt-2 text-ink-2">Ask anything, in English or Nederlands. You can attach images, PDFs and text files.</p>
      <ul className="mt-7 grid w-full max-w-[40rem] gap-2 sm:grid-cols-2">
        {SUGGESTIONS.map((s) => (
          <li key={s.label}>
            <button
              type="button"
              onClick={() => (s.fill ? onStart(s.fill) : onPick(s.label))}
              className="h-full w-full rounded-2xl border-2 border-line px-4 py-3 text-left text-[0.9375rem] font-semibold transition-[border-color,background-color,translate] hover:-translate-y-0.5 hover:border-lav-3 hover:bg-lav"
            >
              {s.label}
              {s.fill && <span className="mt-0.5 block text-[0.8125rem] font-normal text-ink-3">{s.note ?? "Starts the message, you add the details"}</span>}
            </button>
          </li>
        ))}
      </ul>
      <details className="group mt-6 w-full max-w-[40rem] rounded-2xl bg-lav text-left">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-4 py-3 font-display text-[0.9375rem] font-semibold [&::-webkit-details-marker]:hidden">
          New to AI? How to ask MIMO
          <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <ul className="space-y-3 px-4 pb-4">
          {ASK_TIPS.map((t) => (
            <li key={t.t} className="text-[0.9375rem]">
              <strong className="font-semibold">{t.t}.</strong> <span className="text-ink-2">{t.d}</span>
            </li>
          ))}
          <li className="text-[0.9375rem]">
            <strong className="font-semibold">Keep secrets secret.</strong>{" "}
            <span className="text-ink-2">Never share passwords, PINs or verification codes here.</span>
          </li>
        </ul>
      </details>
    </div>
  );
}

function MessageItem({ m, files, thumbs, onRetry, track }: { m: ChatMessage; files: Record<string, Attachment>; thumbs: Record<string, string>; onRetry?: () => void; track: boolean }) {
  if (m.role === "user") {
    return (
      <li className="flex flex-col items-end gap-2" data-role="user">
        {m.attachment_ids.length > 0 && (
          <ul className="flex flex-wrap justify-end gap-2">
            {m.attachment_ids.map((id) => {
              const f = files[id];
              const url = f && thumbs[f.storage_path];
              return url ? (
                <li key={id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt={f.name} className="h-28 max-w-[14rem] rounded-2xl border-2 border-line object-cover" />
                </li>
              ) : (
                <li key={id} className="flex items-center gap-2 rounded-xl bg-lav px-3 py-2 text-[0.8125rem] font-semibold">
                  <FileText className="size-4" aria-hidden /> {f?.name ?? "File"}
                </li>
              );
            })}
          </ul>
        )}
        {m.text && <div className="max-w-[85%] rounded-[22px] rounded-br-md bg-lav-2 px-4 py-2.5 text-[1rem] leading-relaxed whitespace-pre-wrap break-words">{m.text}</div>}
      </li>
    );
  }
  const note =
    m.status === "error" ? "This answer failed." : m.status === "stopped" ? "Stopped." : m.error_code === "length" ? "The answer hit its length limit." : m.error_code === "refusal" ? "MIMO declined to answer this." : null;
  return (
    <li className="flex gap-3" data-role="assistant">
      <Creature id="mimo" mood="happy" track={track} label="" className="mt-1 h-8 w-auto shrink-0" />
      <div className="min-w-0 flex-1">
        <ToolTrail tools={toolUses(m.steps)} />
        {m.text ? <Markdown text={m.text} /> : null}
        <MessageFooter text={m.text} model={m.model} note={note} onRetry={onRetry} />
      </div>
    </li>
  );
}

function DraftItem({ draft, onRetry, track }: { draft: Draft; onRetry: () => void; track: boolean }) {
  return (
    <li className="flex gap-3" data-role="assistant" aria-busy={draft.streaming}>
      <Creature id="mimo" mood={draft.streaming ? "thinking" : draft.error ? "surprised" : "happy"} track={track} label="" className={`mt-1 h-8 w-auto shrink-0 ${draft.streaming ? "animate-bob" : ""}`} />
      <div className="min-w-0 flex-1">
        <ToolTrail tools={draft.tools} />
        {draft.text ? (
          <Markdown text={draft.text} />
        ) : draft.streaming ? (
          <p className="flex items-center gap-1.5 py-2 text-ink-3" role="status">
            <span className="sr-only">MIMO is thinking</span>
            {[0, 1, 2].map((i) => (
              <motion.span key={i} className="size-2 rounded-full bg-purple" animate={{ opacity: [0.25, 1, 0.25], y: [0, -3, 0] }} transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }} aria-hidden />
            ))}
          </p>
        ) : null}
        {draft.error && <ErrorCard message={draft.error.message} action={onRetry} actionLabel="Try again" />}
        {!draft.streaming && !draft.error && <MessageFooter text={draft.text} model={draft.model} note={draft.stopped ? "Stopped." : null} />}
      </div>
    </li>
  );
}

/** What MIMO did while answering, so the person never has to take its word for it. */
function ToolTrail({ tools }: { tools: ToolUse[] }) {
  if (!tools.length) return null;
  return (
    <ul className="mb-2 flex flex-wrap gap-2" aria-label="What MIMO did">
      {tools.map((t) => (
        <li
          key={t.id}
          data-tool={t.name}
          data-status={t.status}
          className={`inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 text-[0.8125rem] font-semibold ${
            t.status === "failed" ? "bg-[#fef3f2] text-[#912018]" : "bg-lav text-ink-2"
          }`}
        >
          {t.status === "running" ? (
            <Loader2 className="size-3.5 animate-spin text-purple" aria-hidden />
          ) : t.status === "failed" ? (
            <X className="size-3.5" aria-hidden />
          ) : (
            <Check className="size-3.5 text-purple-deep" strokeWidth={3} aria-hidden />
          )}
          {t.status === "running" ? `${t.label}…` : t.label}
        </li>
      ))}
    </ul>
  );
}

function MessageFooter({ text, model, note, onRetry }: { text: string; model: string | null; note: string | null; onRetry?: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.8125rem] text-ink-3">
      {text && (
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="-ml-2 inline-flex min-h-9 items-center gap-1.5 rounded-full px-2 font-semibold transition-colors hover:bg-lav hover:text-ink"
        >
          {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
          {copied ? "Copied" : "Copy"}
        </button>
      )}
      {model && <span>via {modelName(model)}</span>}
      {note && <span className="font-semibold text-ink-2">{note}</span>}
      {onRetry && (
        <button type="button" onClick={onRetry} className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-2 font-semibold text-purple-deep transition-colors hover:bg-lav">
          <RotateCw className="size-3.5" aria-hidden /> Try again
        </button>
      )}
    </div>
  );
}

function ErrorCard({ message, action, actionLabel, tone = "error" }: { message: string; action: () => void; actionLabel: string; tone?: "error" | "info" }) {
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`mt-3 flex flex-wrap items-center gap-3 rounded-2xl border px-4 py-3 text-[0.9375rem] ${tone === "error" ? "border-[#fecdca] bg-[#fef3f2] text-[#912018]" : "border-line bg-lav text-ink-2"}`}>
      <span className="flex-1">{message}</span>
      <button type="button" onClick={action} className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white px-3 font-semibold text-ink transition-transform hover:-translate-y-0.5">
        <RotateCw className="size-3.5" aria-hidden /> {actionLabel}
      </button>
    </div>
  );
}

/* ================================================================= conversation list */

function ConversationList({
  items, error, activeId, onOpen, onChanged, onDeleted,
}: {
  items: Conversation[] | null;
  error: boolean;
  activeId: string | null;
  onOpen: (id: string) => void;
  onChanged: () => void;
  onDeleted: (id: string) => void;
}) {
  const groups = useMemo(() => {
    const today = new Date().toDateString();
    const week = new Date().getTime() - 7 * 864e5;
    const g: Record<string, Conversation[]> = { Today: [], "This week": [], Earlier: [] };
    for (const c of items ?? []) {
      const d = new Date(c.updated_at);
      (d.toDateString() === today ? g.Today : d.getTime() > week ? g["This week"] : g.Earlier).push(c);
    }
    return Object.entries(g).filter(([, v]) => v.length);
  }, [items]);

  if (error) return <p className="flex-1 px-4 py-3 text-[0.875rem] text-[#912018]">We couldn&apos;t load your conversations.</p>;
  if (!items)
    return (
      <div className="flex-1 space-y-2 px-3" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-10 animate-pulse rounded-xl bg-lav-2" />
        ))}
      </div>
    );
  if (!items.length) return <p className="flex-1 px-5 py-3 text-[0.875rem] text-ink-3">Your conversations will appear here.</p>;
  return (
    <nav className="flex-1 overflow-y-auto px-2 pb-3" aria-label="Your conversations">
      {groups.map(([label, list]) => (
        <div key={label} className="mt-2">
          <p className="px-3 py-1.5 font-display text-[0.6875rem] font-bold tracking-[0.08em] text-ink-3 uppercase">{label}</p>
          <ul className="space-y-0.5">
            {list.map((c) => (
              <ConversationRow key={c.id} c={c} active={c.id === activeId} onOpen={onOpen} onChanged={onChanged} onDeleted={onDeleted} />
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function ConversationRow({ c, active, onOpen, onChanged, onDeleted }: { c: Conversation; active: boolean; onOpen: (id: string) => void; onChanged: () => void; onDeleted: (id: string) => void }) {
  const [mode, setMode] = useState<"idle" | "menu" | "rename" | "confirm">("idle");
  const [title, setTitle] = useState(c.title ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const title_ = c.title ?? "New conversation";

  if (mode === "rename")
    return (
      <li>
        <form
          className="flex items-center gap-1 rounded-xl bg-white p-1"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!title.trim()) return;
            setBusy(true);
            try {
              await renameConversation(c.id, title);
              setMode("idle");
              onChanged();
            } catch {
              setErr(true);
            } finally {
              setBusy(false);
            }
          }}
        >
          <label htmlFor={`rn-${c.id}`} className="sr-only">
            Conversation name
          </label>
          <input id={`rn-${c.id}`} autoFocus value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === "Escape" && setMode("idle")} className="min-w-0 flex-1 rounded-lg px-2 py-1.5 text-[0.9375rem] outline-2 outline-purple" />
          <button type="submit" disabled={busy} className="grid size-8 place-items-center rounded-lg hover:bg-lav" aria-label="Save name">
            <Check className="size-4" aria-hidden />
          </button>
          <button type="button" onClick={() => setMode("idle")} className="grid size-8 place-items-center rounded-lg hover:bg-lav" aria-label="Cancel">
            <X className="size-4" aria-hidden />
          </button>
        </form>
        {err && <p className="px-3 text-[0.8125rem] text-[#912018]">Couldn&apos;t rename it.</p>}
      </li>
    );

  if (mode === "confirm")
    return (
      <li className="rounded-xl bg-white p-3 text-[0.875rem]">
        <p className="font-semibold">Delete &ldquo;{title_}&rdquo;?</p>
        <p className="mt-0.5 text-ink-3">Its messages and files are deleted for good.</p>
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await deleteConversation(c.id);
                onDeleted(c.id);
              } catch {
                setErr(true);
                setBusy(false);
              }
            }}
            className="rounded-full bg-[#b42318] px-3 py-1.5 font-semibold text-white disabled:opacity-60"
          >
            {busy ? "Deleting…" : "Delete"}
          </button>
          <button type="button" onClick={() => setMode("idle")} className="rounded-full px-3 py-1.5 font-semibold hover:bg-lav">
            Keep
          </button>
        </div>
        {err && <p className="mt-1 text-[#912018]">Couldn&apos;t delete it. Try again.</p>}
      </li>
    );

  return (
    <li className="group relative">
      <button
        type="button"
        onClick={() => onOpen(c.id)}
        aria-current={active ? "page" : undefined}
        className={`block w-full truncate rounded-xl py-2.5 pr-10 pl-3 text-left text-[0.9375rem] transition-colors ${active ? "bg-white font-semibold text-ink" : "text-ink-2 hover:bg-lav-2 hover:text-ink"}`}
      >
        {title_}
      </button>
      <button
        type="button"
        onClick={() => setMode(mode === "menu" ? "idle" : "menu")}
        aria-label={`Options for ${title_}`}
        aria-expanded={mode === "menu"}
        className={`absolute top-1 right-1 grid size-8 place-items-center rounded-lg text-ink-3 transition-opacity hover:bg-lav-2 hover:text-ink focus-visible:opacity-100 ${mode === "menu" || active ? "opacity-100" : "opacity-100 lg:opacity-0 lg:group-hover:opacity-100"}`}
      >
        <MoreHorizontal className="size-4" aria-hidden />
      </button>
      {mode === "menu" && (
        <div className="absolute top-10 right-1 z-10 w-40 rounded-2xl border-2 border-line bg-white p-1 shadow-[0_18px_40px_-20px_rgb(32_22_51/0.35)]">
          <button type="button" onClick={() => (setTitle(c.title ?? ""), setMode("rename"))} className="flex min-h-10 w-full items-center gap-2 rounded-xl px-3 text-left text-[0.875rem] font-semibold hover:bg-lav">
            <Pencil className="size-4" aria-hidden /> Rename
          </button>
          <button type="button" onClick={() => setMode("confirm")} className="flex min-h-10 w-full items-center gap-2 rounded-xl px-3 text-left text-[0.875rem] font-semibold text-[#b42318] hover:bg-[#fef3f2]">
            <Trash2 className="size-4" aria-hidden /> Delete
          </button>
        </div>
      )}
    </li>
  );
}
