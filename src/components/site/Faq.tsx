"use client";

import { useId, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Plus } from "lucide-react";

export type QA = { q: string; a: ReactNode };

/**
 * Accordion: one answer open at a time; buttons with aria-expanded/aria-controls.
 * `defaultOpen` is the answer shown at first (null: all closed); `level` is the heading level of each question.
 */
export function Faq({ items, defaultOpen = 0, level = "h3" }: { items: QA[]; defaultOpen?: number | null; level?: "h3" | "h4" }) {
  const [open, setOpen] = useState<number | null>(defaultOpen);
  const Heading = level;
  const base = useId();
  return (
    <ul className="divide-y-2 divide-line rounded-[32px] border-2 border-line bg-white">
      {items.map((it, i) => {
        const on = open === i;
        const id = `${base}-${i}`;
        return (
          <li key={it.q}>
            <Heading>
              <button
                type="button"
                aria-expanded={on}
                aria-controls={id}
                onClick={() => setOpen(on ? null : i)}
                className="flex min-h-16 w-full items-center justify-between gap-4 px-5 py-4 text-left font-display text-[1rem] leading-snug font-bold transition-colors hover:text-purple-deep sm:px-7 sm:text-[1.0625rem]"
              >
                {it.q}
                <span
                  className={`grid size-9 shrink-0 place-items-center rounded-full transition-[background-color,rotate] duration-300 ease-[var(--ease-spring)] ${on ? "rotate-45 bg-lime" : "bg-lav"}`}
                >
                  <Plus className="size-4" strokeWidth={2.75} aria-hidden />
                </span>
              </button>
            </Heading>
            <AnimatePresence initial={false}>
              {on && (
                <motion.div
                  id={id}
                  role="region"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <div className="space-y-3 px-5 pb-6 text-ink-2 sm:px-7 [&_a]:font-semibold [&_a]:text-purple-deep [&_a]:underline [&_a]:decoration-2 [&_a]:underline-offset-4 [&_li]:pl-1 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
                    {it.a}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </li>
        );
      })}
    </ul>
  );
}
