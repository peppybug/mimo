"use client";

/*
 * Cookie consent.
 *
 * Today MIMO uses no optional cookies or trackers: the only thing stored is this choice itself
 * (strictly necessary, so it needs no consent). The store is ready for optional categories:
 * check useConsent().allows("analytics") before loading anything optional.
 */
import { createContext, useCallback, useContext, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { Creature } from "@/components/mascot/Creature";
import { Button } from "@/components/ui/Button";

export type Category = "analytics";
type Choice = { v: 1; at: string; analytics: boolean };

const KEY = "mimo-consent";
const MAX_AGE = 365 * 24 * 60 * 60 * 1000; // ask again after 12 months
const EVENT = "mimo-consent-change";

function read(): Choice | null {
  try {
    const c = JSON.parse(localStorage.getItem(KEY) ?? "null") as Choice | null;
    if (!c || c.v !== 1 || Date.now() - Date.parse(c.at) > MAX_AGE) return null;
    return c;
  } catch {
    return null;
  }
}
function write(analytics: boolean) {
  localStorage.setItem(KEY, JSON.stringify({ v: 1, at: new Date().toISOString(), analytics } satisfies Choice));
  window.dispatchEvent(new Event(EVENT));
}

// Snapshot as a string so useSyncExternalStore compares by value.
const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
};
const snapshot = () => JSON.stringify(read());
const serverSnapshot = () => "pending";

type Ctx = { allows: (c: Category) => boolean; openSettings: () => void };
const ConsentContext = createContext<Ctx>({ allows: () => false, openSettings: () => {} });
export const useConsent = () => useContext(ConsentContext);

export function ConsentProvider({ children }: { children: ReactNode }) {
  const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const choice = raw === "pending" ? undefined : (JSON.parse(raw) as Choice | null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [analytics, setAnalytics] = useState(false);

  const allows = useCallback((c: Category) => Boolean(choice?.[c]), [choice]);
  const openSettings = useCallback(() => {
    setAnalytics(Boolean(read()?.analytics));
    dialog.current?.showModal();
  }, []);
  const save = (a: boolean) => {
    write(a);
    dialog.current?.close();
  };

  return (
    <ConsentContext.Provider value={{ allows, openSettings }}>
      {children}

      {/* First-visit notice. Both choices are equally easy, and the site works the same either way. */}
      <AnimatePresence>
        {choice === null && (
          <motion.section
            aria-label="Cookie notice"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            transition={{ type: "spring", stiffness: 260, damping: 24, delay: 0.8 }}
            data-consent-banner
            className="fixed inset-x-3 bottom-3 z-[55] sm:inset-x-auto sm:bottom-5 sm:left-5 sm:max-w-[25rem]"
          >
            <div className="relative rounded-[28px] border-2 border-line bg-white p-5 pt-6 shadow-[0_24px_60px_-24px_rgb(32_22_51/0.45)] sm:p-6">
              <Creature id="pebble" mood="hi" label="" className="absolute -top-9 right-6 h-14 w-auto" />
              <h2 className="pr-16 text-[1.05rem] leading-snug font-bold">Cookies? Just the one, sort of.</h2>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-2">
                MIMO doesn&apos;t use tracking or advertising cookies. We only remember your choice on this device. If we
                ever add optional analytics, they stay off unless you turn them on.{" "}
                <Link href="/cookies/" className="font-semibold text-purple-deep underline decoration-2 underline-offset-4">
                  Cookie Policy
                </Link>
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <Button variant="outline" className="px-3" onClick={() => write(false)}>
                  Necessary only
                </Button>
                <Button className="px-3" onClick={() => write(true)}>
                  Accept all
                </Button>
              </div>
              <button
                type="button"
                onClick={openSettings}
                className="mt-2 min-h-11 w-full rounded-full font-display text-[0.8125rem] font-semibold text-ink-2 hover:bg-lav hover:text-ink"
              >
                Choose what to allow
              </button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Settings */}
      <dialog
        ref={dialog}
        aria-labelledby="consent-title"
        onClick={(e) => e.target === dialog.current && dialog.current?.close()}
        className="m-auto w-[min(92vw,32rem)] rounded-[32px] bg-white p-0 text-ink shadow-[0_30px_80px_-20px_rgb(32_22_51/0.35)] open:animate-[dialog-in_360ms_var(--ease-spring)]"
      >
        <div className="relative p-6 sm:p-8">
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            aria-label="Close"
            className="absolute top-3 right-3 grid size-11 place-items-center rounded-full text-ink-3 hover:bg-lav hover:text-ink"
          >
            <X className="size-5" strokeWidth={2.25} />
          </button>
          <h2 id="consent-title" className="pr-10 text-[1.5rem] leading-tight font-bold">
            Cookie settings
          </h2>
          <p className="mt-2 text-ink-2">Choose what MIMO may store on your device. You can change this any time from the footer.</p>

          <ul className="mt-6 space-y-3">
            <li className="flex items-start justify-between gap-4 rounded-[22px] bg-lav p-4">
              <div>
                <p className="font-display text-[0.9375rem] font-bold">Strictly necessary</p>
                <p className="mt-1 text-[0.9375rem] text-ink-2">Remembers this choice. Needed for the site to respect it.</p>
              </div>
              <span className="mt-0.5 shrink-0 rounded-full bg-white px-3 py-1 font-display text-[0.75rem] font-bold text-ink-2">Always on</span>
            </li>
            <li className="flex items-start justify-between gap-4 rounded-[22px] border-2 border-line p-4">
              <div>
                <label htmlFor="consent-analytics" className="font-display text-[0.9375rem] font-bold">
                  Analytics
                </label>
                <p className="mt-1 text-[0.9375rem] text-ink-2">
                  Anonymous statistics about how the site is used. <strong className="font-semibold">Not in use today</strong>: if
                  we add them, they&apos;ll only run with your permission.
                </p>
              </div>
              <Toggle id="consent-analytics" on={analytics} onChange={setAnalytics} />
            </li>
          </ul>

          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => save(false)}>
              Necessary only
            </Button>
            <Button onClick={() => save(analytics)}>Save choices</Button>
          </div>
        </div>
      </dialog>
    </ConsentContext.Provider>
  );
}

function Toggle({ id, on, onChange }: { id: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className={`relative mt-0.5 h-8 w-14 shrink-0 rounded-full transition-colors duration-200 ${on ? "bg-ink" : "bg-lav-3"}`}
    >
      <span
        className={`absolute top-1 left-1 size-6 rounded-full transition-transform duration-300 ease-[var(--ease-spring)] ${on ? "translate-x-6 bg-lime" : "bg-white"}`}
      />
      <span className="sr-only">{on ? "On" : "Off"}</span>
    </button>
  );
}

/** Footer link that reopens the settings. */
export function CookieSettingsButton({ className = "" }: { className?: string }) {
  const { openSettings } = useConsent();
  return (
    <button type="button" onClick={openSettings} className={className}>
      Cookie settings
    </button>
  );
}
