"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { usePrefs } from "@/components/dashboard/ui";
import { applyTextSize, storedTextSize, TEXT_SIZES, type TextSize } from "@/lib/textSize";

/**
 * Pick a text size. It changes straight away, is remembered in this browser, and for signed-in people is also
 * saved to their account so it follows them. Works for everyone, on every plan.
 */
export function TextSizeControl({ onSaved }: { onSaved?: (error: string | null) => void }) {
  const { status } = useAuth();
  const [, save] = usePrefs();
  const [size, setSize] = useState<TextSize>("standard");

  // The page may already be at a saved size (applied in <head> or from the account).
  useEffect(() => {
    const read = () => setSize(storedTextSize());
    read();
    window.addEventListener("mimo:textsize", read);
    return () => window.removeEventListener("mimo:textsize", read);
  }, []);

  const choose = async (v: TextSize) => {
    setSize(v);
    applyTextSize(v);
    window.dispatchEvent(new Event("mimo:textsize"));
    if (status === "signedIn") onSaved?.(await save({ textSize: v }));
  };

  return (
    <fieldset>
      <legend className="sr-only">Text size</legend>
      <div className="grid gap-3 sm:grid-cols-3">
        {TEXT_SIZES.map((o) => (
          <label key={o.value} className="group cursor-pointer">
            <input
              type="radio"
              name="text-size"
              value={o.value}
              checked={size === o.value}
              onChange={() => choose(o.value)}
              className="peer sr-only"
            />
            <span className="flex h-full items-center gap-4 rounded-[22px] border-2 border-line p-4 transition-colors group-hover:border-lav-3 peer-checked:border-ink peer-checked:bg-lav peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-purple-strong">
              <span aria-hidden className="grid w-12 shrink-0 place-items-center font-display font-bold" style={{ fontSize: `${1.25 * o.scale}rem` }}>
                Aa
              </span>
              <span className="flex items-center gap-2 font-semibold">
                <span className="grid size-5 shrink-0 place-items-center rounded-full border-2 border-ink-3 group-has-checked:border-ink" aria-hidden>
                  <span className="size-2.5 scale-0 rounded-full bg-ink transition-transform group-has-checked:scale-100" />
                </span>
                {o.label}
              </span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
