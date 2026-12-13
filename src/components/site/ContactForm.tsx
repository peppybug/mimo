"use client";

import { useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Copy, Send } from "lucide-react";
import { Creature } from "@/components/mascot/Creature";
import { Button } from "@/components/ui/Button";
import { mailto, SITE } from "@/lib/site";

const topics = ["General question", "Bug report", "Feature idea", "Privacy request", "Press or partnerships"];

const field =
  "mt-2 w-full rounded-[18px] border-2 border-line bg-white px-4 py-3 text-[1rem] text-ink transition-colors placeholder:text-ink-3 hover:border-lav-3 focus:border-purple-strong focus:outline-none";

/**
 * The site is static, so there's no server to receive a form. Instead the form writes the email for you
 * and opens it in your own mail app, addressed to us. Nothing is sent until you press send there.
 */
export function ContactForm() {
  const [topic, setTopic] = useState(topics[0]);
  const [sent, setSent] = useState(false);
  const [copied, setCopied] = useState(false);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name") ?? "").trim();
    const message = String(f.get("message") ?? "").trim();
    const body = `${message}\n\n${name ? `— ${name}` : ""}`.trim();
    window.location.href = mailto(`[MIMO] ${topic}`, body);
    setSent(true);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(SITE.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the address is visible anyway */
    }
  };

  return (
    <div className="relative rounded-[36px] bg-lav p-6 sm:p-9">
      <Creature id="mimo" mood={sent ? "happy" : "hi"} track label="" className="absolute -top-12 right-6 h-20 w-auto sm:right-9 sm:h-24" />
      <h2 id="contact-title" className="pr-24 text-[clamp(1.6rem,3vw,2.1rem)] leading-tight font-bold">
        Write to us
      </h2>
      <p className="mt-2 text-ink-2">
        Fill this in and we&apos;ll open it as an email in your mail app, ready to send to{" "}
        <span className="font-semibold text-ink">{SITE.email}</span>.
      </p>

      <form onSubmit={submit} className="mt-7 space-y-5" aria-labelledby="contact-title">
        <fieldset>
          <legend className="font-display text-[0.8125rem] font-bold">What&apos;s it about?</legend>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {topics.map((t) => (
              <label key={t} className="cursor-pointer">
                <input type="radio" name="topic" value={t} checked={topic === t} onChange={() => setTopic(t)} className="peer sr-only" />
                <span className="inline-flex min-h-11 items-center rounded-full border-2 border-lav-3 bg-white px-4 font-display text-[0.8125rem] font-semibold text-ink-2 transition-colors peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-purple-strong hover:border-lav-3">
                  {t}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className="block">
          <span className="font-display text-[0.8125rem] font-bold">
            Your name <span className="font-normal text-ink-3">(optional)</span>
          </span>
          <input name="name" autoComplete="name" className={field} placeholder="How should we greet you?" />
        </label>
        <label className="block">
          <span className="font-display text-[0.8125rem] font-bold">Message</span>
          <textarea
            name="message"
            required
            rows={6}
            className={`${field} resize-y`}
            placeholder={topic === "Bug report" ? "What happened, and what did you expect? Which device and browser?" : "Tell us what's on your mind."}
          />
        </label>
        <Button type="submit" size="lg" className="w-full sm:w-auto">
          <Send className="size-4" aria-hidden /> Open in my email app
        </Button>
      </form>

      <AnimatePresence>
        {sent && (
          <motion.p
            role="status"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-5 rounded-[18px] bg-white px-4 py-3 text-[0.9375rem] text-ink-2"
          >
            Your email app should have opened with your message. If nothing happened, email us at{" "}
            <a className="font-semibold text-purple-deep underline" href={`mailto:${SITE.email}`}>
              {SITE.email}
            </a>
            .
          </motion.p>
        )}
      </AnimatePresence>

      <div className="mt-7 flex flex-wrap items-center gap-x-3 gap-y-2 border-t-2 border-lav-3 pt-6 text-[0.9375rem] text-ink-2">
        Prefer to write directly?
        <button
          type="button"
          onClick={copy}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 font-semibold text-ink transition-colors hover:bg-lime"
        >
          {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
          {copied ? "Copied!" : SITE.email}
        </button>
      </div>
    </div>
  );
}
