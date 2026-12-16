"use client";

/*
 * A book-style foldable phone, drawn in CSS (no product photos, no brand marks).
 * Everything inside is sized in container units (cqw), so each device scales
 * as one picture at any width.
 */
import type { ReactNode } from "react";
import { ArrowUp, ChevronLeft, Mic, PanelLeft, Plus, SquarePen } from "lucide-react";
import { Creature } from "@/components/mascot/Creature";
import { Stagger, StaggerItem } from "@/components/motion/Reveal";

export type Line = { me: boolean; t: string };

/* ---------- shared bits ---------- */

const TITANIUM =
  "bg-[linear-gradient(135deg,#3a4556_0%,#232b37_38%,#1b222c_62%,#2e3846_100%)]";

function Status() {
  const c = "bg-ink";
  return (
    <div className="flex items-center justify-between px-[7%] pt-[3.2%] font-semibold text-ink">
      <span>10:24</span>
      <span className="flex items-end gap-[0.35em]" aria-hidden>
        <span className="flex items-end gap-[0.12em]">
          {[0.35, 0.55, 0.75, 0.95].map((h) => (
            <span key={h} className={`w-[0.22em] rounded-[1px] ${c}`} style={{ height: `${h}em` }} />
          ))}
        </span>
        <span className="relative ml-[0.2em] h-[0.85em] w-[1.75em] rounded-[0.28em] border-[0.09em] border-ink/50 p-[0.1em]">
          <span className="block h-full w-[72%] rounded-[0.14em] bg-ink" />
        </span>
      </span>
    </div>
  );
}

function Bubble({ m, avatar = true }: { m: Line; avatar?: boolean }) {
  return m.me ? (
    <StaggerItem kind="pop" as="p" className="ml-auto max-w-[80%] origin-bottom-right rounded-[1.25em] rounded-br-[0.35em] bg-ink px-[0.95em] py-[0.6em] text-white">
      {m.t}
    </StaggerItem>
  ) : (
    <StaggerItem kind="pop" className="flex origin-bottom-left items-end gap-[0.45em]">
      {avatar && <Creature id="mimo" mood="happy" crop label="" className="size-[2.1em] shrink-0" />}
      <p className="max-w-[80%] rounded-[1.25em] rounded-bl-[0.35em] bg-white px-[0.95em] py-[0.6em] text-ink shadow-[0_0.4em_1.2em_-0.7em_rgb(32_22_51/0.35)]">
        {m.t}
      </p>
    </StaggerItem>
  );
}

function Typing() {
  return (
    <StaggerItem kind="pop" className="flex origin-bottom-left items-end gap-[0.45em]">
      <Creature id="mimo" mood="thinking" crop label="" className="size-[2.1em] shrink-0" />
      <span className="flex gap-[0.3em] rounded-[1.25em] rounded-bl-[0.35em] bg-white px-[1em] py-[0.85em]" role="img" aria-label="MIMO is typing">
        {[0, 1, 2].map((i) => (
          <span key={i} className="size-[0.45em] animate-pulse rounded-full bg-purple" style={{ animationDelay: `${i * 180}ms` }} />
        ))}
      </span>
    </StaggerItem>
  );
}

function Composer({ placeholder }: { placeholder: string }) {
  return (
    <div className="flex items-center gap-[0.5em]">
      <span className="grid size-[2.6em] shrink-0 place-items-center rounded-full bg-white text-ink shadow-[0_0.3em_1em_-0.6em_rgb(32_22_51/0.4)]">
        <Plus className="size-[1.1em]" strokeWidth={2.4} aria-hidden />
      </span>
      <span className="flex h-[2.6em] min-w-0 flex-1 items-center justify-between rounded-full border border-line bg-white pr-[0.3em] pl-[1em] text-ink-3">
        <span className="truncate">{placeholder}</span>
        <span className="grid size-[2em] shrink-0 place-items-center rounded-full bg-lav text-ink-2">
          <Mic className="size-[1em]" strokeWidth={2.2} aria-hidden />
        </span>
      </span>
    </div>
  );
}

function Lens({ className = "" }: { className?: string }) {
  return (
    <span
      className={`relative block aspect-square shrink-0 rounded-full bg-[linear-gradient(150deg,#8b95a6_0%,#3b4452_35%,#1c222b_60%,#6d7788_100%)] p-[4.5%] shadow-[0_0.4cqw_0.9cqw_rgb(0_0_0/0.55)] ${className}`}
    >
      <span className="block size-full rounded-full bg-[#030405] p-[10%] shadow-[inset_0_0.3cqw_0.6cqw_rgb(0_0_0/0.9)]">
        <span className="relative block size-full overflow-hidden rounded-full bg-[radial-gradient(circle_at_50%_55%,#0a0f1a_0%,#121b2e_38%,#05070c_62%,#1b2233_100%)]">
          {/* coating reflections */}
          <span className="absolute inset-[18%] rounded-full blur-[0.3cqw] bg-[conic-gradient(from_210deg,transparent_0deg,rgb(124_92_255/0.35)_40deg,transparent_90deg,transparent_200deg,rgb(80_200_255/0.2)_240deg,transparent_290deg)]" />
          <span className="absolute top-[16%] left-[22%] h-[16%] w-[26%] -rotate-[30deg] rounded-full bg-white/35 blur-[0.25cqw]" />
          <span className="absolute top-[60%] left-[62%] size-[7%] rounded-full bg-white/50" />
        </span>
      </span>
    </span>
  );
}

/* ---------- folded: outside of the open device, back + cover screen ---------- */

export function FoldedPhone({ chat }: { chat: Line[] }) {
  return (
    <figure className="@container relative aspect-[1.42] w-full">
      {/* floor shadow */}
      <div aria-hidden className="absolute inset-x-[6%] -bottom-[4%] h-[10%] rounded-[50%] bg-ink/30 blur-[3cqw]" />

      <div className="absolute inset-0 flex">
        {/* back half */}
        <div
          aria-hidden
          className={`relative h-full flex-1 rounded-l-[7cqw] rounded-r-none ${TITANIUM} shadow-[inset_0_0_0_0.35cqw_#495467,inset_0.6cqw_0.6cqw_1.2cqw_rgb(255_255_255/0.08)]`}
        >
          {/* glass back: deep midnight, lit from the top left */}
          <div className="absolute inset-[0.3cqw] rounded-l-[6.7cqw] rounded-r-none bg-[radial-gradient(140%_100%_at_15%_0%,#3a4557_0%,#252d3a_40%,#171c25_100%)]" />
          {/* broad soft reflection and a bright chamfer on the outer edge */}
          <div className="absolute inset-[0.3cqw] rounded-l-[6.7cqw] rounded-r-none bg-[linear-gradient(105deg,transparent_38%,rgb(255_255_255/0.06)_48%,rgb(255_255_255/0.02)_58%,transparent_66%)]" />
          <div className="absolute inset-[0.3cqw] rounded-l-[6.7cqw] rounded-r-none shadow-[inset_0.25cqw_0_0_rgb(255_255_255/0.12),inset_0_0.25cqw_0_rgb(255_255_255/0.1),inset_0_-1.5cqw_2.5cqw_-1cqw_rgb(0_0_0/0.45)]" />
          {/* camera plateau */}
          <div className="absolute top-[4.5%] left-[6.5%] flex h-[23%] w-[70%] items-center gap-[1.1cqw] rounded-[5.2cqw] bg-[linear-gradient(170deg,#2a313c_0%,#12161c_45%,#0b0e12_100%)] pr-[1.8cqw] pl-[1.1cqw] shadow-[inset_0_0.18cqw_0_rgb(255_255_255/0.14),inset_0_0_0_0.15cqw_rgb(255_255_255/0.05),0_0.8cqw_1.6cqw_-0.4cqw_rgb(0_0_0/0.6)]">
            <Lens className="h-[80%]" />
            <Lens className="h-[80%]" />
            <span className="ml-auto flex flex-col items-center gap-[1.4cqw]">
              <span className="size-[0.8cqw] rounded-full bg-[#030405] shadow-[0_0.1cqw_0_rgb(255_255_255/0.1)]" />
              <span className="size-[2.3cqw] rounded-full bg-[radial-gradient(circle,#fffaf0_0%,#e7dcc0_45%,#a89c80_80%,#5d5648_100%)] shadow-[0_0_0_0.2cqw_#20262f]" />
            </span>
          </div>
          {/* tone-on-tone mascot, where a logo would be */}
          <Creature
            id="mimo"
            blink={false}
            label=""
            className="absolute top-[52%] left-1/2 h-[17%] w-auto -translate-x-1/2 opacity-[0.16] [filter:brightness(0)_invert(1)_drop-shadow(0_0.2cqw_0_rgb(0_0_0/0.8))]"
          />
          {/* side buttons */}
          <span className="absolute top-[20%] -left-[0.35cqw] h-[8%] w-[0.4cqw] rounded-l-full bg-[linear-gradient(90deg,#4a5466,#262d38)]" />
          <span className="absolute top-[31%] -left-[0.35cqw] h-[12%] w-[0.4cqw] rounded-l-full bg-[linear-gradient(90deg,#4a5466,#262d38)]" />
        </div>

        {/* cover screen half */}
        <div className="relative h-full flex-1 rounded-l-none rounded-r-[7cqw] bg-[#20272f] p-[0.45cqw] shadow-[inset_0_0_0_0.35cqw_#495467]">
          <div className="h-full rounded-l-none rounded-r-[6.6cqw] bg-[#05070a] p-[1.1cqw]">
            <div className="relative flex h-full flex-col overflow-hidden rounded-l-[0.6cqw] rounded-r-[5.6cqw] bg-[linear-gradient(180deg,#faf7ff_0%,#f5f0ff_100%)] text-[2.05cqw] leading-[1.35]">
              <span aria-hidden className="absolute top-[2.2%] left-1/2 z-10 size-[2.1cqw] -translate-x-1/2 rounded-full bg-[#05070a] shadow-[inset_0_0_0_0.3cqw_#151a22]" />
              <div className="text-[1.6cqw]">
                <Status />
              </div>
              {/* header */}
              <div className="flex items-center justify-between px-[5%] pt-[3%] pb-[2.5%]">
                <span className="grid size-[2.7em] place-items-center rounded-full bg-white text-ink shadow-[0_0.3em_1em_-0.6em_rgb(32_22_51/0.4)]">
                  <ChevronLeft className="size-[1.2em]" strokeWidth={2.4} aria-hidden />
                </span>
                <span className="flex items-center gap-[0.45em] rounded-full bg-white py-[0.3em] pr-[0.95em] pl-[0.3em] font-display text-[0.92em] font-bold text-ink shadow-[0_0.3em_1em_-0.6em_rgb(32_22_51/0.4)]">
                  <span className="grid size-[1.9em] place-items-center rounded-full bg-lav">
                    <Creature id="mimo" crop label="" className="size-[1.5em]" />
                  </span>
                  MIMO
                </span>
                <span className="grid size-[2.7em] place-items-center rounded-full bg-white text-ink shadow-[0_0.3em_1em_-0.6em_rgb(32_22_51/0.4)]">
                  <SquarePen className="size-[1.05em]" strokeWidth={2.2} aria-hidden />
                </span>
              </div>
              {/* messages */}
              <Stagger gap={0.5} className="flex flex-1 flex-col justify-end gap-[0.55em] px-[5%] pb-[3%]">
                <p className="mb-[0.3em] text-center text-[0.8em] font-semibold text-ink-3">Today 10:24</p>
                {chat.map((m, i) => (
                  <Bubble key={i} m={m} />
                ))}
              </Stagger>
              <div className="px-[5%] pb-[5%]">
                <Composer placeholder="Message MIMO…" />
              </div>
            </div>
          </div>
          <span aria-hidden className="absolute top-[22%] -right-[0.45cqw] h-[12%] w-[0.5cqw] rounded-r-full bg-[#2b3442]" />
        </div>
      </div>
      {/* hinge */}
      <span aria-hidden className="absolute inset-y-0 left-1/2 w-[0.5cqw] -translate-x-1/2 bg-[linear-gradient(90deg,#0b0e13,#2c3440_50%,#0b0e13)]" />
    </figure>
  );
}

/* ---------- open: the full inner screen ---------- */

const history = ["Black holes, explained", "A birthday poem for Sam", "Weekend in Lisbon", "Make my CV sound like me", "Sourdough, day three"];

export function OpenPhone({ chat, after }: { chat: Line[]; after?: ReactNode }) {
  return (
    <figure className="@container relative aspect-[1.48] w-full">
      <div aria-hidden className="absolute inset-x-[8%] -bottom-[3.5%] h-[8%] rounded-[50%] bg-ink/30 blur-[3cqw]" />
      {/* frame */}
      <div className={`absolute inset-0 rounded-[5.2cqw] ${TITANIUM} p-[0.45cqw] shadow-[0_3cqw_6cqw_-3cqw_rgb(32_22_51/0.55)]`}>
        <div className="h-full rounded-[4.8cqw] bg-[#05070a] p-[1.15cqw]">
          <div className="relative flex h-full overflow-hidden rounded-[3.7cqw] bg-white text-[1.4cqw] leading-[1.42]">
            {/* fold crease */}
            <span aria-hidden className="pointer-events-none absolute inset-y-0 left-1/2 z-10 w-[3cqw] -translate-x-1/2 bg-[linear-gradient(90deg,transparent,rgb(32_22_51/0.03)_45%,rgb(255_255_255/0.25)_50%,rgb(32_22_51/0.03)_55%,transparent)]" />
            <span aria-hidden className="absolute top-[2.4%] left-[75%] z-10 size-[1.5cqw] rounded-full bg-[#05070a] shadow-[inset_0_0_0_0.22cqw_#151a22]" />

            {/* sidebar */}
            <aside className="flex w-[27%] shrink-0 flex-col bg-lav px-[1.6%] pb-[2%] [border-right:1px_solid_var(--color-line)]">
              <div className="text-[0.95em]">
                <Status />
              </div>
              <div className="mt-[8%] flex items-center justify-between px-[4%]">
                <span className="flex items-center gap-[0.4em] font-display text-[1.15em] font-extrabold text-ink">
                  <Creature id="mimo" crop label="" className="size-[1.6em]" />
                  mimo
                </span>
                <PanelLeft className="size-[1.2em] text-ink-2" strokeWidth={2} aria-hidden />
              </div>
              <span className="mt-[9%] flex items-center gap-[0.55em] rounded-full bg-ink px-[1em] py-[0.6em] font-semibold text-white">
                <SquarePen className="size-[1em]" strokeWidth={2.2} aria-hidden />
                New chat
              </span>
              <p className="mt-[10%] px-[4%] font-display text-[0.7em] font-bold tracking-[0.08em] text-ink-3 uppercase">Today</p>
              <ul className="mt-[3%] space-y-[0.15em]">
                {history.map((h, i) => (
                  <li
                    key={h}
                    className={`truncate rounded-[0.8em] px-[0.8em] py-[0.5em] ${i === 0 ? "bg-white font-semibold text-ink shadow-[0_0.3em_1em_-0.7em_rgb(32_22_51/0.4)]" : "text-ink-2"}`}
                  >
                    {h}
                  </li>
                ))}
              </ul>
              <div className="mt-auto flex items-center gap-[0.6em] px-[4%]">
                <span className="grid size-[2.2em] place-items-center rounded-full bg-lime font-display text-[0.85em] font-bold text-ink">A</span>
                <span className="leading-tight">
                  <span className="block font-semibold text-ink">Alex</span>
                  <span className="block text-[0.85em] text-ink-3">Free plan</span>
                </span>
              </div>
            </aside>

            {/* conversation */}
            <div className="flex min-w-0 flex-1 flex-col bg-[#fbf9ff]">
              <div className="flex items-center justify-between px-[4%] pt-[4.2%] pb-[2%]">
                <span className="font-semibold text-ink">Black holes, explained</span>
              </div>
              <Stagger gap={0.45} className="mx-auto flex w-full max-w-[80%] flex-1 flex-col justify-end gap-[0.75em] pb-[3%]">
                {chat.map((m, i) => (
                  <Bubble key={i} m={m} />
                ))}
                {after}
              </Stagger>
              <div className="mx-auto w-full max-w-[80%] pb-[4%]">
                <div className="flex items-center gap-[0.6em] rounded-[1.4em] border border-line bg-white py-[0.45em] pr-[0.45em] pl-[1.1em] shadow-[0_0.6em_2em_-1.2em_rgb(32_22_51/0.35)]">
                  <Plus className="size-[1.1em] text-ink-2" strokeWidth={2.2} aria-hidden />
                  <span className="flex-1 text-ink-3">Ask a follow-up…</span>
                  <Mic className="size-[1.1em] text-ink-2" strokeWidth={2.2} aria-hidden />
                  <span className="grid size-[2.2em] place-items-center rounded-full bg-ink text-white">
                    <ArrowUp className="size-[1.1em]" strokeWidth={2.6} aria-hidden />
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* buttons on the top edge */}
      <span aria-hidden className="absolute -top-[0.4cqw] right-[14%] h-[0.5cqw] w-[6%] rounded-t-full bg-[#2b3442]" />
      <span aria-hidden className="absolute -top-[0.4cqw] right-[22%] h-[0.5cqw] w-[4%] rounded-t-full bg-[#2b3442]" />
    </figure>
  );
}

export { Typing };
