"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useReducedMotionConfig, useSpring } from "motion/react";
import { CREATURES, type CreatureId, type Face } from "./creatures";

export type Mood = "hi" | "happy" | "thinking" | "surprised";

type Props = {
  id?: CreatureId;
  mood?: Mood;
  /** Eyes follow the pointer. */
  track?: boolean;
  /** Occasional blink. */
  blink?: boolean;
  /** Tight crop for icons and avatars. */
  crop?: boolean;
  className?: string;
  /** Accessible name. Pass "" when decorative. */
  label?: string;
};

/* The body acts too: squash when happy, tilt when thinking, stretch when surprised. */
const body: Record<Mood, { scaleX: number; scaleY: number; rotate: number }> = {
  hi: { scaleX: 1, scaleY: 1, rotate: 0 },
  happy: { scaleX: 1.06, scaleY: 0.92, rotate: 0 },
  thinking: { scaleX: 1, scaleY: 1, rotate: -8 },
  surprised: { scaleX: 0.95, scaleY: 1.07, rotate: 0 },
};

function Eyes({ f, mood, color }: { f: Face; mood: Mood; color: string }) {
  const s = f.size;
  const L = f.x - f.gap / 2;
  const R = f.x + f.gap / 2;
  const y = f.y;
  if (mood === "happy") {
    const arc = (x: number, yy: number, w: number) => (
      <path
        d={`M${x - w} ${yy + 3 * s}Q${x} ${yy - 9 * s} ${x + w} ${yy + 3 * s}`}
        fill="none"
        stroke={color}
        strokeWidth={6 * s}
        strokeLinecap="round"
      />
    );
    return (
      <>
        {arc(L, y, 8 * s)}
        {arc(R, y + s, 6.5 * s)}
      </>
    );
  }
  if (mood === "thinking") {
    const dx = 5 * s;
    const dy = -6 * s;
    return (
      <>
        <ellipse cx={L + dx} cy={y + dy} rx={7 * s} ry={8.5 * s} fill={color} />
        <path d={`M${R + dx - 6 * s} ${y + dy}h${12 * s}`} stroke={color} strokeWidth={5.5 * s} strokeLinecap="round" />
        <path d={`M${f.x + 4 * s} ${y + 20 * s}h${9 * s}`} stroke={color} strokeWidth={4.5 * s} strokeLinecap="round" />
      </>
    );
  }
  if (mood === "surprised") {
    return (
      <>
        <circle cx={L - 2 * s} cy={y - 3 * s} r={9.5 * s} fill={color} />
        <circle cx={R + 2 * s} cy={y - 2 * s} r={8 * s} fill={color} />
        <ellipse cx={f.x} cy={y + 20 * s} rx={4.5 * s} ry={6 * s} fill={color} />
      </>
    );
  }
  return (
    <>
      <ellipse cx={L} cy={y} rx={7.5 * s} ry={9.5 * s} fill={color} />
      <ellipse cx={R} cy={y + s} rx={6 * s} ry={7.8 * s} fill={color} />
    </>
  );
}

/**
 * One member of the MIMO family. Flat colour, no outline, two mismatched eyes.
 * Holds up from a 16px favicon to a full hero illustration.
 */
export function Creature({ id = "mimo", mood = "hi", track = false, blink = true, crop = false, className, label }: Props) {
  const c = CREATURES[id];
  // Respects both the device setting and the account's motion preference (MotionConfig in Providers).
  const reduce = useReducedMotionConfig() ?? false;
  const ref = useRef<SVGSVGElement>(null);

  // Eyes drift toward the pointer.
  const gx = useMotionValue(0);
  const gy = useMotionValue(0);
  const sx = useSpring(gx, { stiffness: 140, damping: 18 });
  const sy = useSpring(gy, { stiffness: 140, damping: 18 });
  useEffect(() => {
    if (!track || reduce) return;
    const onMove = (ev: PointerEvent) => {
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      const dx = (ev.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2);
      const dy = (ev.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2);
      gx.set(Math.max(-1, Math.min(1, dx)) * 6);
      gy.set(Math.max(-1, Math.min(1, dy)) * 4);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [track, reduce, gx, gy]);

  // Occasional blink, at a slightly different rhythm for every creature.
  const [shut, setShut] = useState(false);
  useEffect(() => {
    if (!blink || reduce) return;
    let t: ReturnType<typeof setTimeout>;
    let u: ReturnType<typeof setTimeout>;
    const next = () => {
      t = setTimeout(() => {
        setShut(true);
        u = setTimeout(() => setShut(false), 120);
        next();
      }, 2200 + Math.random() * 4200);
    };
    next();
    return () => {
      clearTimeout(t);
      clearTimeout(u);
    };
  }, [blink, reduce]);

  const f = c.face;
  const blinking = shut && mood === "hi";

  return (
    <svg
      ref={ref}
      viewBox={crop ? "18 18 164 164" : "0 0 200 200"}
      className={className}
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      overflow="visible"
    >
      <motion.g
        initial={false}
        animate={body[mood]}
        transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 14 }}
        style={{ originX: 0.5, originY: 1 }}
      >
        <path d={c.path} fill={c.color} />
        <g transform={f.rot ? `rotate(${f.rot} ${f.x} ${f.y})` : undefined}>
          <motion.g style={{ x: sx, y: sy }}>
            <motion.g animate={{ scaleY: blinking ? 0.12 : 1 }} transition={{ duration: 0.06 }} style={{ originY: 0.5 }}>
              <Eyes f={f} mood={mood} color={c.eye} />
            </motion.g>
          </motion.g>
        </g>
      </motion.g>
    </svg>
  );
}
