"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";

/**
 * Mimo: a little speech-bubble creature with a lime sprout.
 * Flat, three-tone shading (lit, base, shadow), no outline, so it holds up from
 * a 16px favicon to a full hero illustration.
 */

export type Expression = "hi" | "happy" | "wink" | "curious" | "thinking" | "surprised" | "sleepy" | "love";
export type Prop = "none" | "pencil" | "heart" | "tag" | "speed";

type Props = {
  expression?: Expression;
  prop?: Prop;
  /** Eyes follow the pointer. */
  track?: boolean;
  /** Gentle idle bob. */
  float?: boolean;
  shadow?: boolean;
  className?: string;
  /** Accessible name. Pass "" when decorative. */
  label?: string;
};

export const MIMO = {
  lit: "#B9A3FF",
  base: "#A78BFA",
  shade: "#8F70F0",
  deep: "#7A58E6",
  ink: "#201633",
  blush: "#FF9ECF",
  lime: "#C6FF00",
  limeShade: "#9CD300",
  limeStem: "#86B800",
};

const BODY =
  "M150 72C222 72 256 114 256 166C256 222 214 260 150 260C132 260 116 257 102 251L68 266L77 232C55 214 44 192 44 166C44 114 78 72 150 72Z";

const L = { x: 120, y: 166 };
const R = { x: 180, y: 166 };
const ink = MIMO.ink;
const line = { fill: "none", stroke: ink, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

/* ---------- Face parts ---------- */

function Eye({ x, y, rx = 17, ry = 22 }: { x: number; y: number; rx?: number; ry?: number }) {
  return (
    <g>
      <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={ink} />
      <circle cx={x + rx * 0.3} cy={y - ry * 0.36} r={rx * 0.38} fill="#fff" />
      <circle cx={x - rx * 0.36} cy={y + ry * 0.4} r={rx * 0.16} fill="#fff" />
    </g>
  );
}
const Arc = ({ x, y }: { x: number; y: number }) => (
  <path d={`M${x - 15} ${y + 6}Q${x} ${y - 14} ${x + 15} ${y + 6}`} {...line} strokeWidth={7} />
);
const Closed = ({ x, y }: { x: number; y: number }) => (
  <path d={`M${x - 14} ${y + 2}Q${x} ${y + 12} ${x + 14} ${y + 2}`} {...line} strokeWidth={6} />
);
const HeartShape = ({ x, y, s = 1, fill }: { x: number; y: number; s?: number; fill: string }) => (
  <path
    d={`M${x} ${y + 14 * s}C${x - 26 * s} ${y - 2 * s} ${x - 16 * s} ${y - 24 * s} ${x} ${y - 9 * s}C${x + 16 * s} ${y - 24 * s} ${x + 26 * s} ${y - 2 * s} ${x} ${y + 14 * s}Z`}
    fill={fill}
  />
);

type MouthKind = "smile" | "grin" | "o" | "small-o" | "wavy" | "smirk";
function Mouth({ kind }: { kind: MouthKind }) {
  switch (kind) {
    case "smile":
      return <path d="M139 200Q150 211 161 200" {...line} strokeWidth={6} />;
    case "grin":
      return (
        <g>
          <path d="M134 197Q150 224 166 197Z" fill={ink} stroke={ink} strokeWidth={4} strokeLinejoin="round" />
          <ellipse cx={150} cy={210} rx={8} ry={5} fill={MIMO.blush} />
        </g>
      );
    case "o":
      return <ellipse cx={150} cy={207} rx={8} ry={10} fill={ink} />;
    case "small-o":
      return <ellipse cx={150} cy={205} rx={5} ry={5} fill={ink} />;
    case "wavy":
      return <path d="M138 205Q144 199 150 205T162 205" {...line} strokeWidth={5} />;
    case "smirk":
      return <path d="M140 204Q153 210 163 198" {...line} strokeWidth={6} />;
  }
}

function Face({ e }: { e: Expression }) {
  const cheeks = (o = 0.75) => (
    <g fill={MIMO.blush} opacity={o}>
      <ellipse cx={92} cy={196} rx={14} ry={8} />
      <ellipse cx={208} cy={196} rx={14} ry={8} />
    </g>
  );
  switch (e) {
    case "hi":
      return (<><Eye {...L} /><Eye {...R} /><Mouth kind="smile" />{cheeks()}</>);
    case "happy":
      return (<><Arc {...L} /><Arc {...R} /><Mouth kind="grin" />{cheeks(0.9)}</>);
    case "wink":
      return (<><Arc {...L} /><Eye {...R} /><Mouth kind="grin" />{cheeks(0.85)}</>);
    case "curious":
      return (<><Eye x={L.x} y={L.y} rx={18} ry={24} /><Eye x={R.x} y={R.y + 4} rx={13} ry={16} /><Mouth kind="smirk" />{cheeks(0.6)}</>);
    case "thinking":
      return (
        <>
          <Eye x={L.x + 6} y={L.y - 6} rx={14} ry={18} />
          <Eye x={R.x + 6} y={R.y - 6} rx={14} ry={18} />
          <path d="M100 138L130 134" {...line} strokeWidth={5} />
          <Mouth kind="wavy" />
        </>
      );
    case "surprised":
      return (<><Eye x={L.x} y={L.y - 2} rx={19} ry={23} /><Eye x={R.x} y={R.y - 2} rx={19} ry={23} /><Mouth kind="o" /></>);
    case "sleepy":
      return (<><Closed {...L} /><Closed {...R} /><Mouth kind="small-o" />{cheeks(0.6)}</>);
    case "love":
      return (
        <>
          <HeartShape x={L.x} y={L.y} fill="#FF4FA3" />
          <HeartShape x={R.x} y={R.y} fill="#FF4FA3" />
          <Mouth kind="grin" />
          {cheeks(1)}
        </>
      );
  }
}

/* ---------- Things floating around Mimo ---------- */

function Extras({ e, still }: { e: Expression; still: boolean }) {
  const loop = still ? undefined : { repeat: Infinity, duration: 2.2, ease: "easeInOut" as const };
  let c: ReactNode = null;
  if (e === "thinking") {
    c = (
      <g>
        <path d="M222 58c0-15 12-24 30-24h14c18 0 30 9 30 24s-12 24-30 24h-14c-4 0-8 0-11-1l-12 8 3-12c-6-5-10-11-10-19Z" fill="#fff" stroke="#E4D9FF" strokeWidth={3} />
        {[244, 259, 274].map((cx, i) => (
          <motion.circle
            key={cx}
            cx={cx}
            cy={58}
            r={4.5}
            fill={MIMO.deep}
            animate={still ? undefined : { y: [0, -5, 0] }}
            transition={loop ? { ...loop, duration: 0.9, delay: i * 0.15 } : undefined}
          />
        ))}
      </g>
    );
  } else if (e === "sleepy") {
    c = (
      <g fill={MIMO.deep} fontFamily="var(--font-unbounded), sans-serif" fontWeight={700}>
        <motion.text x={226} y={84} fontSize={22} animate={still ? undefined : { y: [0, -8, 0], opacity: [0.4, 1, 0.4] }} transition={loop}>
          z
        </motion.text>
        <motion.text x={248} y={52} fontSize={32} animate={still ? undefined : { y: [0, -10, 0], opacity: [0.3, 1, 0.3] }} transition={loop ? { ...loop, delay: 0.5 } : undefined}>
          Z
        </motion.text>
      </g>
    );
  } else if (e === "love") {
    c = (
      <g>
        <motion.g animate={still ? undefined : { y: [0, -10, 0] }} transition={loop}>
          <HeartShape x={56} y={78} s={0.6} fill="#FF4FA3" />
        </motion.g>
        <motion.g animate={still ? undefined : { y: [0, -12, 0] }} transition={loop ? { ...loop, delay: 0.6 } : undefined}>
          <HeartShape x={250} y={70} s={0.85} fill="#FF4FA3" />
        </motion.g>
      </g>
    );
  } else if (e === "surprised") {
    c = (
      <g {...line} stroke={ink} strokeWidth={6}>
        <path d="M52 88L40 74" />
        <path d="M70 70L64 54" />
        <path d="M248 88L260 74" />
        <path d="M230 70L236 54" />
      </g>
    );
  }
  return (
    <AnimatePresence mode="wait">
      {c && (
        <motion.g key={e} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
          {c}
        </motion.g>
      )}
    </AnimatePresence>
  );
}

/* ---------- Props Mimo can hold ---------- */

function HeldProp({ p }: { p: Prop }) {
  switch (p) {
    case "pencil":
      return (
        <g transform="rotate(-35 262 170)">
          <rect x={250} y={110} width={24} height={86} rx={6} fill={MIMO.lime} />
          <rect x={262} y={110} width={12} height={86} fill={MIMO.limeShade} />
          <rect x={250} y={104} width={24} height={14} rx={5} fill={MIMO.blush} />
          <path d="M250 196h24l-12 24Z" fill="#F7E3C4" />
          <path d="M257 210h10l-5 10Z" fill={ink} />
        </g>
      );
    case "heart":
      return (
        <g>
          <HeartShape x={150} y={236} s={1.5} fill="#FF4FA3" />
          <path d="M132 228q6-8 14-6" fill="none" stroke="#fff" strokeOpacity={0.7} strokeWidth={5} strokeLinecap="round" />
        </g>
      );
    case "tag":
      return (
        <g transform="rotate(10 250 200)">
          <path d="M226 200l22-22h56a8 8 0 0 1 8 8v44a8 8 0 0 1-8 8h-56Z" fill={MIMO.lime} />
          <circle cx={244} cy={208} r={5} fill="#fff" />
          <text x={280} y={218} textAnchor="middle" fontFamily="var(--font-figtree), sans-serif" fontWeight={900} fontSize={28} fill={ink}>
            $0
          </text>
        </g>
      );
    case "speed":
      return (
        <g {...line} stroke={MIMO.lime} strokeWidth={8}>
          <path d="M6 132h22" />
          <path d="M-14 168h34" />
          <path d="M0 204h20" />
        </g>
      );
    default:
      return null;
  }
}

/* ---------- Mimo ---------- */

export function Mimo({
  expression = "hi",
  prop = "none",
  track = true,
  float = true,
  shadow = true,
  className,
  label = "Mimo, the MIMO mascot",
}: Props) {
  const uid = useId().replace(/:/g, "");
  const clip = `mimo-clip-${uid}`;
  const reduce = useReducedMotion() ?? false;
  const ref = useRef<SVGSVGElement>(null);

  const gx = useMotionValue(0);
  const gy = useMotionValue(0);
  const sx = useSpring(gx, { stiffness: 130, damping: 18 });
  const sy = useSpring(gy, { stiffness: 130, damping: 18 });

  useEffect(() => {
    if (!track || reduce) return;
    const onMove = (ev: PointerEvent) => {
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      const dx = (ev.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2);
      const dy = (ev.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2);
      gx.set(Math.max(-1, Math.min(1, dx)) * 8);
      gy.set(Math.max(-1, Math.min(1, dy)) * 5);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [track, reduce, gx, gy]);

  const [blink, setBlink] = useState(false);
  useEffect(() => {
    if (reduce) return;
    let t: ReturnType<typeof setTimeout>;
    const next = () => {
      t = setTimeout(() => {
        setBlink(true);
        setTimeout(() => setBlink(false), 130);
        next();
      }, 2400 + Math.random() * 3400);
    };
    next();
    return () => clearTimeout(t);
  }, [reduce]);

  const still = reduce || !float;
  const blinks = blink && ["hi", "curious", "surprised", "thinking"].includes(expression);
  const tilt = expression === "curious" ? -8 : expression === "sleepy" ? 5 : prop === "speed" ? 8 : 0;
  const waving = expression === "hi" && !reduce && prop === "none";

  const sprout = {
    thinking: still ? { rotate: 0 } : { rotate: [0, 360] },
    sleepy: { rotate: 62, y: 4 },
    surprised: { rotate: 0, scale: 1.18, y: -6 },
  }[expression as "thinking" | "sleepy" | "surprised"] ?? (still ? { rotate: 0 } : { rotate: [-7, 7, -7] });
  const sproutT =
    expression === "thinking" && !still
      ? { duration: 1.1, repeat: Infinity, ease: "linear" as const }
      : expression === "sleepy" || expression === "surprised"
        ? { type: "spring" as const, stiffness: 200, damping: 12 }
        : { duration: 3.2, repeat: Infinity, ease: "easeInOut" as const };

  return (
    <svg
      ref={ref}
      viewBox="0 0 300 300"
      className={className}
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      focusable="false"
      style={{ overflow: "visible" }}
    >
      <defs>
        <clipPath id={clip}>
          <path d={BODY} />
        </clipPath>
      </defs>

      {shadow && (
        <motion.ellipse
          cx={150}
          cy={280}
          rx={92}
          ry={10}
          fill={ink}
          opacity={0.1}
          animate={still ? undefined : { scaleX: [1, 0.84, 1] }}
          transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
          style={{ originX: 0.5 }}
        />
      )}

      <motion.g animate={still ? undefined : { y: [0, -10, 0] }} transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}>
        <motion.g animate={{ rotate: tilt }} transition={{ type: "spring", stiffness: 140, damping: 13 }} style={{ originX: 0.5, originY: 1 }}>
          {/* Squash-and-stretch whenever the expression changes */}
          <motion.g
            key={expression}
            initial={reduce ? false : { scaleY: 0.9, scaleX: 1.07 }}
            animate={{ scaleY: 1, scaleX: 1 }}
            transition={{ type: "spring", stiffness: 420, damping: 11 }}
            style={{ originX: 0.5, originY: 1 }}
          >
            {/* Feet */}
            <ellipse cx={128} cy={258} rx={17} ry={10} fill={MIMO.shade} />
            <ellipse cx={176} cy={258} rx={17} ry={10} fill={MIMO.shade} />

            {/* Arms */}
            <ellipse cx={46} cy={190} rx={13} ry={19} transform="rotate(28 46 190)" fill={MIMO.shade} />
            <motion.g
              animate={waving ? { rotate: [0, -70, -45, -70, -45, -70, 0] } : { rotate: 0 }}
              transition={waving ? { duration: 2, repeat: Infinity, repeatDelay: 2.6, ease: "easeInOut" } : { duration: 0.3 }}
              style={{ originX: 0.2, originY: 0.1 }}
            >
              <ellipse cx={254} cy={190} rx={13} ry={19} transform="rotate(-28 254 190)" fill={MIMO.shade} />
            </motion.g>

            {/* Sprout */}
            <motion.g animate={sprout} transition={sproutT} style={{ originX: 0.43, originY: 1 }}>
              <g transform="translate(150 78) scale(1.25) translate(-150 -78)">
              <path d="M150 78C150 66 150 58 150 50" fill="none" stroke={MIMO.limeStem} strokeWidth={6} strokeLinecap="round" />
              <path d="M150 52C130 52 115 41 113 24C132 22 148 34 150 52Z" fill={MIMO.lime} />
              <path d="M150 52C140 44 128 34 113 24C132 22 148 34 150 52Z" fill={MIMO.limeShade} />
              <path d="M150 50C162 30 182 24 198 32C190 50 168 56 150 50Z" fill={MIMO.lime} />
              <path d="M150 50C166 46 182 40 198 32C190 50 168 56 150 50Z" fill={MIMO.limeShade} />
              </g>
            </motion.g>

            {/* Body, flat three-tone */}
            <path d={BODY} fill={MIMO.shade} />
            <g clipPath={`url(#${clip})`}>
              <circle cx={136} cy={150} r={118} fill={MIMO.base} />
              <ellipse cx={104} cy={108} rx={34} ry={20} transform="rotate(-30 104 108)" fill={MIMO.lit} />
            </g>

            {/* Face */}
            <motion.g style={{ x: sx, y: sy }}>
              <motion.g animate={{ scaleY: blinks ? 0.1 : 1 }} transition={{ duration: 0.06 }} style={{ originY: 0.4 }}>
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.g
                    key={expression}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.16 }}
                  >
                    <Face e={expression} />
                  </motion.g>
                </AnimatePresence>
              </motion.g>
            </motion.g>

            <HeldProp p={prop} />
          </motion.g>
        </motion.g>
      </motion.g>

      <Extras e={expression} still={reduce} />
    </svg>
  );
}
