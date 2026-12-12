"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { Mimo, type Expression } from "@/components/mascot/Mimo";
import { Button } from "./Button";

export type LaunchKind = "start" | "signin" | "social";

const copy: Record<LaunchKind, { title: string; body: string; face: Expression }> = {
  start: {
    title: "You found us early!",
    body: "The MIMO app isn't open yet. This site is a first look at what we're building, and sign-up opens soon.",
    face: "happy",
  },
  signin: {
    title: "Accounts aren't open yet",
    body: "There's nothing to sign in to just yet. When MIMO opens, you'll be able to create a free account right here.",
    face: "wink",
  },
  social: {
    title: "Mimo's still setting up its profiles",
    body: "Our social channels go live with the app. Until then, Mimo is practising its best posts.",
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

  const open = useCallback((k: LaunchKind) => {
    setKind(k);
    ref.current?.showModal();
  }, []);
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
        className="m-auto w-[min(92vw,30rem)] rounded-[var(--radius-card)] border border-line bg-night-850 p-0 text-text shadow-[0_40px_80px_-30px_rgb(0_0_0/0.8)] backdrop:bg-night-950/70 open:animate-[dialog-in_320ms_var(--ease-out)]"
      >
        <div className="relative px-7 pt-6 pb-7 sm:px-9">
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="absolute top-3 right-3 grid size-11 place-items-center rounded-full text-muted transition-colors hover:bg-white/[0.06] hover:text-text"
          >
            <X className="size-5" strokeWidth={2.25} />
          </button>
          <Mimo expression={c.face} track={false} shadow={false} className="mx-auto -mb-1 h-32 w-auto" label="" />
          <h2 id="launch-title" className="mt-4 text-center text-2xl font-bold text-lav-50">
            {c.title}
          </h2>
          <p id="launch-body" className="mt-2.5 text-center text-muted">
            {c.body}
          </p>
          <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-center">
            <Button variant="secondary" onClick={close}>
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
