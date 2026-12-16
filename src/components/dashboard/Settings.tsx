"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Cookie, Download } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Alert } from "@/components/auth/ui";
import { useConsent } from "@/components/consent/Consent";
import { Creature } from "@/components/mascot/Creature";
import { Button } from "@/components/ui/Button";
import { TextSizeControl } from "@/components/ui/TextSizeControl";
import type { Prefs } from "@/lib/preferences";
import { supabase } from "@/lib/supabase";
import { Block, DashHeader, Toggle, useAvatar, usePrefs } from "./ui";

/** Only settings that really do something. Preferences are saved to the account, so they follow you to every device. */
export function Settings() {
  const [saved, save] = usePrefs();
  // Optimistic: the control moves straight away, and goes back if the save fails.
  const [pending, setPending] = useState<Partial<Prefs>>({});
  const prefs = { ...saved, ...pending };
  const avatar = useAvatar();
  const { openSettings } = useConsent();
  const [busy, setBusy] = useState<keyof Prefs | null>(null);
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  async function change(patch: Partial<Prefs>) {
    const key = Object.keys(patch)[0] as keyof Prefs;
    setBusy(key);
    setMsg(null);
    setPending((p) => ({ ...p, ...patch }));
    const err = await save(patch);
    setPending((p) => {
      const rest = { ...p };
      delete rest[key];
      return rest;
    });
    setBusy(null);
    setMsg(err ? { tone: "error", text: err } : { tone: "success", text: "Saved to your account." });
  }

  return (
    <div className="space-y-12">
      <DashHeader eyebrow="Settings" title="Make it comfortable">
        These are saved to your account, so they follow you to every device you sign in on.
      </DashHeader>

      <Block title="Text size" intro="Bigger text everywhere in MIMO: the website, your account and the chat.">
        <TextSizeControl onSaved={(err) => setMsg(err ? { tone: "error", text: err } : { tone: "success", text: "Saved to your account." })} />
        <p className="mt-3 text-[0.9375rem] text-ink-3">
          Your browser&apos;s own zoom works too (Ctrl and + on a computer, or pinch on a phone).{" "}
          <Link href="/accessibility/" className="font-semibold text-purple-deep underline underline-offset-4">More about accessibility</Link>
        </p>
      </Block>

      <Block title="Motion" intro="MIMO moves a lot: pages slide, the crew bounce and blink.">
        <fieldset className="grid gap-3 sm:grid-cols-2" disabled={busy === "motion"}>
          <legend className="sr-only">Animation</legend>
          {(
            [
              { v: "system", t: "Follow my device", d: "Calm down only when your device asks for reduced motion." },
              { v: "reduce", t: "Reduce motion", d: "Keep things still everywhere, on every device." },
            ] as const
          ).map((o) => (
            <label key={o.v} className="group cursor-pointer">
              <input type="radio" name="motion" value={o.v} checked={prefs.motion === o.v} onChange={() => change({ motion: o.v })} className="peer sr-only" />
              <span className="flex h-full flex-col rounded-[22px] border-2 border-line p-4 transition-colors group-hover:border-lav-3 peer-checked:border-ink peer-checked:bg-lav peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-purple-strong">
                <span className="flex items-center gap-2 font-semibold">
                  <span className="grid size-5 place-items-center rounded-full border-2 border-ink-3 group-has-checked:border-ink" aria-hidden>
                    <span className="size-2.5 scale-0 rounded-full bg-ink transition-transform group-has-checked:scale-100" />
                  </span>
                  {o.t}
                </span>
                <span className="mt-1 pl-7 text-[0.9375rem] text-ink-3">{o.d}</span>
              </span>
            </label>
          ))}
        </fieldset>
      </Block>

      <Block title="Your crew member">
        <div className="flex items-center gap-5">
          <span className="grid size-16 shrink-0 place-items-center rounded-[20px] bg-lav">
            <Creature id={avatar} mood="hi" track={prefs.mascotFollow} label="" className="h-[64%] w-auto" />
          </span>
          <div className="min-w-0 flex-1">
            <Toggle
              id="pref-follow"
              label="Eyes follow your pointer"
              hint="Your crew member watches where you point on your account pages. Turn it off if it's distracting."
              checked={prefs.mascotFollow}
              disabled={busy === "mascotFollow"}
              onChange={(v) => change({ mascotFollow: v })}
            />
          </div>
        </div>
      </Block>

      <Alert tone={msg?.tone}>{msg?.text}</Alert>

      <Block title="Cookies" intro="Saved in this browser only, because cookie choices are about the device you're on.">
        <Button variant="outline" onClick={openSettings}>
          <Cookie className="size-4" aria-hidden /> Cookie settings
        </Button>
      </Block>

      <Block title="Your data">
        <ExportData />
        <p className="mt-6 text-[0.9375rem] text-ink-2">
          Want to leave?{" "}
          <Link href="/account/security/#delete" className="inline-flex items-center gap-1 font-semibold text-[#b42318] underline decoration-2 underline-offset-4">
            Delete your account <ArrowRight className="size-4" aria-hidden />
          </Link>
        </p>
      </Block>
    </div>
  );
}

/**
 * Download a copy of what MIMO stores about you: your login details and your profile row, read fresh from the
 * server. Built in the browser; tokens are never included.
 */
function ExportData() {
  const { user: me } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function run() {
    setBusy(true);
    setError(null);
    const sb = supabase();
    const [{ data: u, error: ue }, { data: p, error: pe }, convs, msgs, files, usage] = await Promise.all([
      sb.auth.getUser(),
      sb.from("profiles").select("*").eq("id", me!.id).maybeSingle(),
      // Row-level security limits each of these to the signed-in person's own rows.
      sb.from("conversations").select("id, title, created_at, updated_at").order("created_at"),
      sb.from("messages").select("id, conversation_id, role, text, status, model, attachment_ids, created_at").order("created_at"),
      sb.from("attachments").select("id, name, mime_type, size_bytes, created_at"),
      sb.from("usage_events").select("kind, provider, model, input_tokens, output_tokens, cache_read_tokens, cache_write_tokens, units, cost_usd, estimated, created_at").order("created_at"),
    ]);
    setBusy(false);
    if (ue || pe || convs.error || msgs.error || files.error || usage.error || !u.user) return setError("We couldn't put your data together. Please try again.");
    const user = u.user;
    const data = {
      exported_at: new Date().toISOString(),
      account: {
        id: user.id,
        email: user.email,
        email_confirmed_at: user.email_confirmed_at,
        created_at: user.created_at,
        last_sign_in_at: user.last_sign_in_at,
        sign_in_methods: (user.identities ?? []).map((i) => ({ provider: i.provider, connected_at: i.created_at, email: i.identity_data?.email })),
      },
      profile: p,
      conversations: convs.data.map((c) => ({ ...c, messages: msgs.data.filter((m) => m.conversation_id === c.id) })),
      // File contents stay in your private storage; open a conversation to view them.
      files: files.data,
      usage: usage.data,
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `mimo-data-${new Date().toISOString().slice(0, 10)}.json` });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <div>
      <p className="text-[0.9375rem] text-ink-2">A copy of everything we store about you, as a JSON file: your login details, your profile, your conversations, a list of your files and your usage.</p>
      <Button variant="ink" onClick={run} disabled={busy} className="mt-4">
        <Download className="size-4" aria-hidden /> {busy ? "Preparing…" : "Download my data"}
      </Button>
      <Alert tone="error" className="mt-4">
        {error}
      </Alert>
    </div>
  );
}
