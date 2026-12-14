"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { Creature, type Mood } from "@/components/mascot/Creature";
import type { CrewId } from "@/components/mascot/creatures";
import { Button } from "./Button";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { authConfigured } from "@/lib/supabase";

export type LaunchKind = "start" | "signin" | "social" | "plus" | "pro" | "business";

const copy: Record<LaunchKind, { title: string; body: string; who: CrewId; face: Mood }> = {
  start: {
    title: "You found us early!",
    body: "The MIMO app isn't open yet. This site is a first look at what we're building, and sign-up opens soon.",
    who: "mimo",
    face: "happy",
  },
  signin: {
    title: "Accounts aren't open yet",
    body: "There's nothing to sign in to just yet. When MIMO opens, you'll be able to create a free account right here.",
    who: "pebble",
    face: "surprised",
  },
  plus: {
    title: "MIMO Plus isn't on sale yet",
    body: "You're on MIMO Free, which already includes everything you need to get going. We'll let you know as soon as Plus opens.",
    who: "boot",
    face: "happy",
  },
  pro: {
    title: "MIMO Pro isn't on sale yet",
    body: "You're on MIMO Free, which already includes everything you need to get going. We'll let you know as soon as Pro opens.",
    who: "pebble",
    face: "happy",
  },
  business: {
    title: "MIMO Business isn't on sale yet",
    body: "We're building MIMO Business with the first teams that want it. Email us and we'll talk about what your organisation needs.",
    who: "boot",
    face: "happy",
  },
  social: {
    title: "The crew is still setting up its profiles",
    body: "Our social channels go live with the app. Until then, Flick is practising its best posts.",
    who: "flick",
    face: "thinking",
  },
};

const LaunchContext = createContext<(kind: LaunchKind) => void>(() => {});

export function useLaunch() {
  return useContext(LaunchContext);
}

export function LaunchProvider({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [kind, setKind] = useState<LaunchKind>("start");

  const router = useRouter();
  const { status } = useAuth();

  /*
   * With accounts switched on, the calls to action go to the real flows: Get started → sign up (or your account),
   * Sign in → sign in, Get Plus/Pro → sign up for Free first (paid plans aren't on sale yet). Without them, a dialog
   * explains that MIMO isn't open yet.
   */
  const open = useCallback(
    (k: LaunchKind) => {
      const signedIn = status === "signedIn";
      if (authConfigured && k === "start") return router.push(signedIn ? "/account/" : "/signup/");
      if (authConfigured && k === "signin") return router.push(signedIn ? "/account/" : "/signin/");
      if (authConfigured && (k === "plus" || k === "pro") && !signedIn) return router.push(`/signup/?plan=${k}`);
      setKind(k);
      ref.current?.showModal();
    },
    [router, status],
  );
  const close = () => ref.current?.close();
  const c = copy[kind];

  return (
    <LaunchContext.Provider value={open}>
      {children}
      <dialog
        ref={ref}
        aria-labelledby="launch-title"
        aria-describedby="launch-body"
        onClick={(e) => e.target === ref.current && close()}
        className="m-auto w-[min(92vw,30rem)] overflow-visible rounded-[32px] bg-white p-0 text-ink shadow-[0_30px_80px_-20px_rgb(32_22_51/0.35)] open:animate-[dialog-in_360ms_var(--ease-spring)]"
      >
        <div className="relative px-7 pt-2 pb-8 sm:px-9">
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="absolute top-3 right-3 grid size-11 place-items-center rounded-full text-ink-3 transition-colors hover:bg-lav hover:text-ink"
          >
            <X className="size-5" strokeWidth={2.25} />
          </button>
          <Creature id={c.who} mood={c.face} className="mx-auto -mt-16 h-32 w-auto" label="" />
          <h2 id="launch-title" className="mt-3 text-center text-[1.6rem] leading-tight font-bold text-ink">
            {c.title}
          </h2>
          <p id="launch-body" className="mt-3 text-center text-ink-2">
            {c.body}
          </p>
          <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-center">
            <Button variant="outline" onClick={close}>
              Close
            </Button>
            <Button
              onClick={() => {
                close();
                document.getElementById("features")?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              Keep exploring MIMO
            </Button>
          </div>
        </div>
      </dialog>
    </LaunchContext.Provider>
  );
}
