"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { MailCheck } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { authMessage } from "@/lib/auth/errors";
import { siteUrl } from "@/lib/auth/redirect";
import { Alert, Field, Submit } from "./ui";

/** Seconds left before an action can run again. */
export function useCooldown(): [number, (s: number) => void] {
  const [until, setUntil] = useState(0);
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!until) return;
    const tick = () => {
      const n = Date.now();
      setNow(n);
      if (n >= until) setUntil(0);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [until]);
  const left = until ? Math.max(0, Math.ceil((until - now) / 1000)) : 0;
  return [left, (s: number) => setUntil(Date.now() + s * 1000)];
}

/**
 * "Check your inbox." Lets people resend the confirmation email (rate limited here and by Supabase),
 * or type the 6-digit code from the email, which also works when the email is opened on another device.
 */
export function CheckEmail({ email, next = "/account/?welcome=1", startCooldown = true }: { email: string; next?: string; startCooldown?: boolean }) {
  const router = useRouter();
  const [left, cool] = useCooldown();
  const [msg, setMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<"resend" | "code" | null>(null);

  useEffect(() => {
    if (startCooldown) cool(60);
    // only on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function resend() {
    setBusy("resend");
    setMsg(null);
    const { error } = await supabase().auth.resend({ type: "signup", email, options: { emailRedirectTo: siteUrl("/auth/confirm/") } });
    setBusy(null);
    if (error) return setMsg({ tone: "error", text: authMessage(error) });
    cool(60);
    setMsg({ tone: "success", text: "Sent! It can take a minute to arrive." });
  }

  async function verify(e: FormEvent) {
    e.preventDefault();
    const token = code.replace(/\D/g, "");
    if (token.length !== 6) return setMsg({ tone: "error", text: "Enter the 6-digit code from the email." });
    setBusy("code");
    setMsg(null);
    const { error } = await supabase().auth.verifyOtp({ email, token, type: "email" });
    setBusy(null);
    if (error) return setMsg({ tone: "error", text: authMessage(error, "That code isn't right or has expired.") });
    router.replace(next);
  }

  return (
    <div>
      <div className="flex items-start gap-4 rounded-[28px] bg-lav p-5 sm:p-6">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-lime">
          <MailCheck className="size-6" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="font-display text-[1.05rem] font-bold">Check your inbox</p>
          <p className="mt-1 text-ink-2">
            We sent a confirmation link to <strong className="break-all text-ink">{email}</strong>. Open it to finish setting up your
            account. The link expires in an hour.
          </p>
        </div>
      </div>

      <form onSubmit={verify} className="mt-6" noValidate>
        <Field
          label="Or enter the 6-digit code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          placeholder="123456"
          className="max-w-[16rem]"
        />
        <Submit busy={busy === "code"} variant="ink" className="mt-4 w-full sm:w-auto">
          Confirm code
        </Submit>
      </form>

      <Alert tone={msg?.tone} className="mt-6">
        {msg?.text}
      </Alert>

      <div className="mt-8 border-t-2 border-line pt-6 text-ink-2">
        <p>Nothing yet? Check your spam folder, or</p>
        <button
          type="button"
          onClick={resend}
          disabled={left > 0 || busy === "resend"}
          className="mt-1 min-h-11 font-semibold text-purple-deep underline decoration-2 underline-offset-4 hover:text-ink disabled:cursor-not-allowed disabled:text-ink-3 disabled:no-underline"
        >
          {busy === "resend" ? "Sending…" : left > 0 ? `Send it again in ${left}s` : "Send the email again"}
        </button>
      </div>
    </div>
  );
}
