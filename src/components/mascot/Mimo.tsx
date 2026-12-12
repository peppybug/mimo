"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";

export type Expression =
  | "hi"
  | "happy"
  | "wink"
  | "curious"
  | "thinking"
  | "surprised"
  | "sleepy"
  | "love";

type Props = {
  expression?: Expression;
  /** Eyes follow the pointer. */
  track?: boolean;
  /** Gentle idle float. */
  float?: boolean;
  /** Show the soft cast shadow under Mimo. */
  shadow?: boolean;
  className?: string;
  label?: string;
};

const EYE_L = { x: 164, y: 212 };
const EYE_R = { x: 236, y: 212 };
const BODY =
  "M200 66 C286 66 334 134 340 222 C346 312 298 364 200 364 C102 364 54 312 60 222 C66 134 114 66 200 66 Z";

const ICE = "#cff3ff";
const ICE_GLOW = "#7fd4ff";
const BLUSH = "#ff9fc9";

/* ---------- Eye and mouth shapes ---------- */

function OvalEye({ x, y, rx = 17, ry = 24, grad }: { x: number; y: number; rx?: number; ry?: number; grad: string }) {
  return (
    <g>
      <ellipse cx={x} cy={y} rx={rx + 10} ry={ry + 10} fill={ICE_GLOW} opacity={0.14} />
      <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={`url(#${grad})`} />
      <circle cx={x - rx * 0.32} cy={y - ry * 0.38} r={rx * 0.27} fill="#fff" opacity={0.95} />
    </g>
  );
}

function ArcEye({ x, y }: { x: number; y: number }) {
  const d = `M${x - 18} ${y + 7} Q${x} ${y - 18} ${x + 18} ${y + 7}`;
  return (
    <g fill="none" strokeLinecap="round">
      <path d={d} stroke={ICE_GLOW} strokeWidth={22} opacity={0.14} />
      <path d={d} stroke={ICE} strokeWidth={9} />
    </g>
  );
}

function SleepyEye({ x, y }: { x: number; y: number }) {
  const d = `M${x - 17} ${y + 2} Q${x} ${y + 13} ${x + 17} ${y + 2}`;
  return (
    <g fill="none" strokeLinecap="round">
      <path d={d} stroke={ICE_GLOW} strokeWidth={20} opacity={0.12} />
      <path d={d} stroke={ICE} strokeWidth={8} />
    </g>
  );
}

function HalfLidEye({ x, y, grad }: { x: number; y: number; grad: string }) {
  const d = `M${x - 17} ${y - 2} L${x + 17} ${y - 2} A17 21 0 0 1 ${x - 17} ${y - 2} Z`;
  return (
    <g>
      <ellipse cx={x} cy={y + 6} rx={26} ry={22} fill={ICE_GLOW} opacity={0.12} />
      <path d={d} fill={`url(#${grad})`} />
      <path d={`M${x - 20} ${y - 3} L${x + 20} ${y - 7}`} stroke={ICE} strokeWidth={6} strokeLinecap="round" />
    </g>
  );
}

function HeartEye({ x, y }: { x: number; y: number }) {
  const d = `M${x} ${y + 16} C${x - 30} ${y - 2} ${x - 18} ${y - 26} ${x} ${y - 10} C${x + 18} ${y - 26} ${x + 30} ${y - 2} ${x} ${y + 16} Z`;
  return (
    <g>
      <ellipse cx={x} cy={y} rx={28} ry={26} fill={BLUSH} opacity={0.16} />
      <path d={d} fill={BLUSH} />
      <circle cx={x - 9} cy={y - 8} r={3.5} fill="#fff" opacity={0.9} />
    </g>
  );
}

function Mouth({ kind }: { kind: "smile" | "grin" | "o" | "small-o" | "wavy" | "smirk" }) {
  const stroke = { fill: "none", stroke: ICE, strokeWidth: 6, strokeLinecap: "round" as const };
  switch (kind) {
    case "smile":
      return <path d="M186 249 Q200 262 214 249" {...stroke} />;
    case "grin":
      return <path d="M181 246 Q200 274 219 246 Q200 252 181 246 Z" fill={ICE} />;
    case "o":
      return <ellipse cx={200} cy={256} rx={8} ry={10} fill={ICE} />;
    case "small-o":
      return <ellipse cx={200} cy={254} rx={5} ry={5} fill={ICE} opacity={0.85} />;
    case "wavy":
      return <path d="M186 256 Q193 250 200 256 T214 256" {...stroke} strokeWidth={5} />;
    case "smirk":
      return <path d="M188 254 Q203 261 215 248" {...stroke} />;
  }
}

/* ---------- Face per expression ---------- */

function Face({ expression, grad }: { expression: Expression; grad: string }) {
  const L = EYE_L;
  const R = EYE_R;
  const cheeks = (opacity = 0.5) => (
    <g fill={BLUSH} opacity={opacity}>
      <ellipse cx={128} cy={246} rx={13} ry={7} />
      <ellipse cx={272} cy={246} rx={13} ry={7} />
    </g>
  );
  switch (expression) {
    case "hi":
      return (
        <>
          <OvalEye {...L} grad={grad} />
          <OvalEye {...R} grad={grad} />
          <Mouth kind="smile" />
          {cheeks()}
        </>
      );
    case "happy":
      return (
        <>
          <ArcEye {...L} />
          <ArcEye {...R} />
          <Mouth kind="grin" />
          {cheeks(0.65)}
        </>
      );
    case "wink":
      return (
        <>
          <ArcEye {...L} />
          <OvalEye {...R} grad={grad} />
          <Mouth kind="grin" />
          {cheeks(0.55)}
        </>
      );
    case "curious":
      return (
        <>
          <OvalEye x={L.x} y={L.y} rx={19} ry={27} grad={grad} />
          <OvalEye x={R.x} y={R.y + 3} rx={14} ry={18} grad={grad} />
          <Mouth kind="smirk" />
          {cheeks(0.4)}
        </>
      );
    case "thinking":
      return (
        <>
          <OvalEye x={L.x + 4} y={L.y - 4} rx={15} ry={21} grad={grad} />
          <HalfLidEye x={R.x} y={R.y} grad={grad} />
          <Mouth kind="wavy" />
        </>
      );
    case "surprised":
      return (
        <>
          <OvalEye x={L.x} y={L.y - 2} rx={22} ry={26} grad={grad} />
          <OvalEye x={R.x} y={R.y - 2} rx={22} ry={26} grad={grad} />
          <Mouth kind="o" />
        </>
      );
    case "sleepy":
      return (
        <>
          <SleepyEye {...L} />
          <SleepyEye {...R} />
          <Mouth kind="small-o" />
          {cheeks(0.35)}
        </>
      );
    case "love":
      return (
        <>
          <HeartEye {...L} />
          <HeartEye {...R} />
          <Mouth kind="grin" />
          {cheeks(0.8)}
        </>
      );
  }
}

/* ---------- Little extras floating around Mimo ---------- */

function Extras({ expression, still }: { expression: Expression; still: boolean }) {
  const loop = still ? undefined : { repeat: Infinity, duration: 2.4, ease: "easeInOut" as const };
  let content: ReactNode = null;
  if (expression === "thinking") {
    content = (
      <g fill="#d8cdff">
        {[
          [332, 112, 6],
          [354, 82, 9],
          [378, 46, 13],
        ].map(([cx, cy, r], i) => (
          <motion.circle
            key={i}
            cx={cx}
            cy={cy}
            r={r}
            initial={{ opacity: 0 }}
            animate={{ opacity: still ? 0.9 : [0.35, 1, 0.35] }}
            transition={loop ? { ...loop, delay: i * 0.3 } : undefined}
          />
        ))}
      </g>
    );
  } else if (expression === "sleepy") {
    content = (
      <g fill="#d8cdff" fontFamily="var(--font-display)" fontWeight={700}>
        <motion.text
          x={352}
          y={128}
          fontSize={26}
          animate={still ? undefined : { y: [0, -12, 0], opacity: [0.5, 1, 0.5] }}
          transition={loop}
        >
          z
        </motion.text>
        <motion.text
          x={374}
          y={84}
          fontSize={38}
          animate={still ? undefined : { y: [0, -14, 0], opacity: [0.4, 1, 0.4] }}
          transition={loop ? { ...loop, delay: 0.6 } : undefined}
        >
          Z
        </motion.text>
      </g>
    );
  } else if (expression === "love") {
    const heart = (x: number, y: number, s: number) =>
      `M${x} ${y + 8 * s} C${x - 15 * s} ${y - 1 * s} ${x - 9 * s} ${y - 13 * s} ${x} ${y - 5 * s} C${x + 9 * s} ${y - 13 * s} ${x + 15 * s} ${y - 1 * s} ${x} ${y + 8 * s} Z`;
    content = (
      <g fill={BLUSH}>
        <motion.path d={heart(84, 96, 1.1)} animate={still ? undefined : { y: [0, -10, 0] }} transition={loop} />
        <motion.path
          d={heart(330, 70, 1.5)}
          animate={still ? undefined : { y: [0, -12, 0] }}
          transition={loop ? { ...loop, delay: 0.5 } : undefined}
        />
      </g>
    );
  }
  return (
    <AnimatePresence mode="wait">
      {content && (
        <motion.g
          key={expression}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          {content}
        </motion.g>
      )}
    </AnimatePresence>
  );
}

/* ---------- Mimo ---------- */

export function Mimo({
  expression = "hi",
  track = true,
  float = true,
  shadow = true,
  className,
  label = "Mimo, the MIMO mascot",
}: Props) {
  const uid = useId().replace(/:/g, "");
  const id = (n: string) => `${n}-${uid}`;
  const reduce = useReducedMotion() ?? false;
  const svgRef = useRef<SVGSVGElement>(null);

  // Eye tracking
  const gx = useMotionValue(0);
  const gy = useMotionValue(0);
  const sx = useSpring(gx, { stiffness: 120, damping: 18 });
  const sy = useSpring(gy, { stiffness: 120, damping: 18 });

  useEffect(() => {
    if (!track || reduce) return;
    const onMove = (e: PointerEvent) => {
      const el = svgRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2);
      const dy = (e.clientY - (r.top + r.height * 0.45)) / (window.innerHeight / 2);
      gx.set(Math.max(-1, Math.min(1, dx)) * 9);
      gy.set(Math.max(-1, Math.min(1, dy)) * 6);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [track, reduce, gx, gy]);

  // Blinking
  const [blink, setBlink] = useState(false);
  useEffect(() => {
    if (reduce) return;
    let t: ReturnType<typeof setTimeout>;
    const loop = () => {
      t = setTimeout(
        () => {
          setBlink(true);
          setTimeout(() => setBlink(false), 140);
          loop();
        },
        2600 + Math.random() * 3200,
      );
    };
    loop();
    return () => clearTimeout(t);
  }, [reduce]);

  const blinks = blink && ["hi", "curious", "surprised"].includes(expression);
  const still = reduce || !float;
  const tilt = expression === "curious" ? -7 : expression === "sleepy" ? 4 : 0;
  const waving = expression === "hi" && !reduce;

  return (
    <svg
      ref={svgRef}
      viewBox="0 -14 400 444"
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      focusable="false"
      className={className}
      style={{ overflow: "visible" }}
    >
      <defs>
        <radialGradient id={id("body")} cx="34%" cy="26%" r="80%">
          <stop offset="0%" stopColor="#f4f0ff" />
          <stop offset="34%" stopColor="#c9bbff" />
          <stop offset="68%" stopColor="#929dff" />
          <stop offset="100%" stopColor="#5a44de" />
        </radialGradient>
        <radialGradient id={id("pod")} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#d8cdff" />
          <stop offset="60%" stopColor="#7a62ff" />
          <stop offset="100%" stopColor="#3b2db0" />
        </radialGradient>
        <radialGradient id={id("orb")} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="45%" stopColor="#ffc3df" />
          <stop offset="100%" stopColor="#a58bff" />
        </radialGradient>
        <radialGradient id={id("hl")} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id("ground")} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#000" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id("rim")} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0.45" stopColor={ICE_GLOW} stopOpacity="0" />
          <stop offset="1" stopColor={ICE_GLOW} stopOpacity="0.9" />
        </linearGradient>
        <linearGradient id={id("visor")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d2358" />
          <stop offset="1" stopColor="#070a20" />
        </linearGradient>
        <linearGradient id={id("eye")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor={ICE} />
        </linearGradient>
        <clipPath id={id("clip")}>
          <path d={BODY} />
        </clipPath>
      </defs>

      {shadow && (
        <motion.ellipse
          cx={200}
          cy={414}
          rx={118}
          ry={15}
          fill={`url(#${id("ground")})`}
          animate={still ? undefined : { scaleX: [1, 0.86, 1], opacity: [1, 0.7, 1] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          style={{ transformBox: "fill-box", originX: 0.5 }}
        />
      )}

      <motion.g
        animate={still ? undefined : { y: [0, -14, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      >
        <motion.g
          animate={{ rotate: tilt }}
          transition={{ type: "spring", stiffness: 140, damping: 14 }}
          style={{ originX: 0.5, originY: 1 }}
        >
          {/* Antenna */}
          <motion.g
            animate={still ? undefined : { rotate: [-5, 5, -5] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            style={{ originX: 0.1, originY: 1 }}
          >
            <path d="M200 76 C197 48 210 30 232 24" fill="none" stroke="#c2b2ff" strokeWidth={8} strokeLinecap="round" />
            <path d="M199 70 C198 52 206 38 220 30" fill="none" stroke="#fff" strokeOpacity={0.5} strokeWidth={2.5} strokeLinecap="round" />
            <circle cx={236} cy={21} r={26} fill={BLUSH} opacity={0.16} />
            <motion.circle
              cx={236}
              cy={21}
              fill={`url(#${id("orb")})`}
              animate={{ r: expression === "surprised" ? 17 : 13 }}
              transition={{ type: "spring", stiffness: 300, damping: 12 }}
            />
          </motion.g>

          {/* Arms (behind the body) */}
          <motion.g
            animate={waving ? { rotate: [0, -58, -38, -58, -38, -58, 0] } : { rotate: 0 }}
            transition={
              waving ? { duration: 2.2, repeat: Infinity, repeatDelay: 2.8, ease: "easeInOut" } : { duration: 0.4 }
            }
            style={{ originX: 0.85, originY: 0.12 }}
          >
            <ellipse cx={74} cy={296} rx={20} ry={32} transform="rotate(28 74 296)" fill={`url(#${id("pod")})`} />
          </motion.g>
          <ellipse cx={326} cy={296} rx={20} ry={32} transform="rotate(-28 326 296)" fill={`url(#${id("pod")})`} />

          {/* Body */}
          <path d={BODY} fill={`url(#${id("body")})`} />
          <g clipPath={`url(#${id("clip")})`}>
            {/* Shadow plane: everything outside the lit ellipse */}
            <path
              d="M0 0 H400 V440 H0 Z M175 190 m-178 0 a178 168 0 1 0 356 0 a178 168 0 1 0 -356 0"
              fillRule="evenodd"
              fill="#2e2290"
              opacity={0.32}
            />
            <path d={BODY} fill="none" stroke={`url(#${id("rim")})`} strokeWidth={14} />
            <ellipse cx={146} cy={126} rx={62} ry={36} transform="rotate(-28 146 126)" fill={`url(#${id("hl")})`} />
          </g>

          {/* Ear pods */}
          {[54, 346].map((cx) => (
            <g key={cx}>
              <circle cx={cx} cy={204} r={26} fill={`url(#${id("pod")})`} />
              <circle cx={cx} cy={204} r={12} fill="#1b2154" />
              <circle cx={cx} cy={204} r={6} fill={ICE} opacity={0.85} />
            </g>
          ))}

          {/* Visor */}
          <rect x={97} y={143} width={206} height={140} rx={68} fill="#ece6ff" opacity={0.4} />
          <rect x={104} y={150} width={192} height={126} rx={61} fill={`url(#${id("visor")})`} />
          <path d="M136 168 Q200 150 264 168" fill="none" stroke="#fff" strokeOpacity={0.14} strokeWidth={7} strokeLinecap="round" />

          {/* Face */}
          <motion.g style={{ x: sx, y: sy }}>
            <motion.g
              animate={{ scaleY: blinks ? 0.08 : 1 }}
              transition={{ duration: 0.07 }}
              style={{ originY: 0.45 }}
            >
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.g
                  key={expression}
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  
                >
                  <Face expression={expression} grad={id("eye")} />
                </motion.g>
              </AnimatePresence>
            </motion.g>
          </motion.g>

          {/* Chest light */}
          <circle cx={200} cy={322} r={16} fill={ICE_GLOW} opacity={0.2} />
          <circle cx={200} cy={322} r={7} fill={ICE} />
        </motion.g>
      </motion.g>

      <Extras expression={expression} still={reduce} />
    </svg>
  );
}
