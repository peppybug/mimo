/**
 * The MIMO family: flat, abstract little creatures.
 *
 * Every creature is one solid shape plus MIMO's signature face: two ink dots of
 * slightly different sizes, so each one looks curious and a little lopsided.
 * Shapes are drawn as smooth closed curves through a handful of points, all in
 * a 200 × 200 box with the "floor" at y ≈ 172.
 */

type Pt = [number, number] | [number, number, "s"]; // "s" = sharp corner

/** Closed Catmull-Rom curve through the points; "s" points stay sharp. */
function curve(P: Pt[]): string {
  const n = P.length;
  const f = (v: number) => +v.toFixed(1);
  let d = `M${f(P[0][0])} ${f(P[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = P[(i - 1 + n) % n];
    const p1 = P[i];
    const p2 = P[(i + 1) % n];
    const p3 = P[(i + 2) % n];
    const k1 = p1[2] === "s" ? 0 : 1 / 6;
    const k2 = p2[2] === "s" ? 0 : 1 / 6;
    d += `C${f(p1[0] + (p2[0] - p0[0]) * k1)} ${f(p1[1] + (p2[1] - p0[1]) * k1)} ${f(p2[0] - (p3[0] - p1[0]) * k2)} ${f(p2[1] - (p3[1] - p1[1]) * k2)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + "Z";
}

/** Rounded polygon: extra points near each corner give soft corners and straight-ish sides. */
function rounded(V: [number, number][], R: number | number[]): Pt[] {
  const out: Pt[] = [];
  V.forEach((v, i) => {
    const r = Array.isArray(R) ? R[i] : R;
    if (!r) {
      out.push([v[0], v[1], "s"]);
      return;
    }
    const a = V[(i - 1 + V.length) % V.length];
    const b = V[(i + 1) % V.length];
    const toward = (q: [number, number]): Pt => {
      const dx = q[0] - v[0];
      const dy = q[1] - v[1];
      const L = Math.hypot(dx, dy);
      return [v[0] + (dx / L) * r, v[1] + (dy / L) * r];
    };
    out.push(toward(a), [v[0] + (a[0] + b[0] - 2 * v[0]) * 0.06, v[1] + (a[1] + b[1] - 2 * v[1]) * 0.06], toward(b));
  });
  return out;
}

function polar(cx: number, cy: number, radii: number[], rot = 0): Pt[] {
  return radii.map((r, i) => {
    const t = rot + (i * 2 * Math.PI) / radii.length;
    return [cx + r * Math.cos(t), cy + r * Math.sin(t)];
  });
}

export type Face = { x: number; y: number; gap: number; size: number; rot: number };

export type Creature = {
  name: string;
  color: string;
  eye: string;
  path: string;
  face: Face;
};

function make(name: string, color: string, pts: Pt[], f: [number, number], gap: number, opts: { s?: number; r?: number; eye?: string } = {}): Creature {
  const s = opts.s ?? 1;
  return {
    name,
    color,
    eye: opts.eye ?? "#201633",
    path: curve(pts),
    face: { x: f[0], y: f[1], gap: gap * s * 1.25, size: s * 1.3, rot: opts.r ?? 0 },
  };
}

/* ---------- The crew: the five you meet every day in MIMO ---------- */

export const CREW = {
  mimo: make(
    "Mimo",
    "#8055E8",
    [[52, 162], [44, 124], [66, 100], [74, 86], [64, 62], [80, 38], [108, 32], [132, 46], [134, 72], [122, 90], [146, 104], [160, 134], [150, 164], [100, 172]],
    [100, 62],
    20,
    { s: 0.8 },
  ),
  pebble: make(
    "Pebble",
    "#201633",
    polar(100, 104, [66, 61, 69, 58, 65, 71, 62, 68, 64, 60], -0.3),
    [100, 94],
    26,
    { eye: "#C6FF00" },
  ),
  flick: make(
    "Flick",
    "#D946EF",
    [[56, 164], [40, 120], [56, 80], [76, 96], [84, 56], [108, 28, "s"], [128, 62], [152, 98], [158, 138], [134, 168]],
    [100, 126],
    24,
  ),
  moon: make(
    "Moon",
    "#FF4D4D",
    [[84, 30], [48, 58], [36, 108], [56, 152], [104, 174], [156, 158], [128, 140], [92, 126], [76, 96], [84, 62], [100, 38]],
    [60, 106],
    17,
    { s: 0.8, r: 12 },
  ),
  boot: make(
    "Boot",
    "#22C55E",
    [[58, 34], [102, 30], [108, 96], [152, 106], [168, 140], [150, 168], [80, 168], [50, 150], [52, 90]],
    [80, 72],
    22,
    { s: 0.85 },
  ),
};

/* ---------- The extended family: they drop by on the landing page ---------- */

export const FAMILY = {
  nib: make("Nib", "#A78BFA", rounded([[42, 46], [160, 40], [164, 152], [38, 168]], [38, 38, 44, 0]), [106, 96], 26),
  wedge: make("Wedge", "#C6FF00", rounded([[80, 34], [168, 158], [36, 164]], 30), [96, 124], 24, { r: 4 }),
  bean: make("Bean", "#FF4FA3", [[38, 102], [60, 58], [110, 48], [158, 66], [170, 112], [144, 152], [114, 140], [84, 154], [50, 142]], [108, 94], 26),
  drip: make("Drip", "#FF7A2F", [[152, 30, "s"], [160, 94], [142, 148], [96, 168], [50, 148], [40, 102], [66, 62], [110, 46]], [100, 114], 26),
  puddle: make(
    "Puddle",
    "#14B8A6",
    [[26, 150], [38, 116], [70, 94], [106, 88], [142, 96], [168, 118], [178, 150], [150, 164], [110, 158], [70, 166]],
    [112, 124],
    22,
    { s: 0.85 },
  ),
  lemon: make("Lemon", "#FFC531", [[30, 150, "s"], [56, 84], [112, 46], [170, 50, "s"], [154, 114], [96, 158]], [104, 100], 24, { r: -24 }),
  peanut: make(
    "Peanut",
    "#B26B3F",
    [[28, 106], [44, 70], [80, 68], [100, 84], [124, 64], [164, 70], [178, 106], [160, 142], [124, 146], [100, 128], [76, 146], [40, 140]],
    [142, 100],
    20,
    { s: 0.85 },
  ),
  scoop: make("Scoop", "#38BDF8", [[30, 72], [66, 64], [100, 72], [136, 62], [170, 70], [164, 124], [132, 162], [86, 168], [48, 142]], [100, 100], 26),
  tofu: make("Tofu", "#3B6CF6", rounded([[48, 54], [152, 42], [160, 152], [44, 158]], 34), [104, 96], 26, { r: -6 }),
};

export const CREATURES = { ...CREW, ...FAMILY };
export type CrewId = keyof typeof CREW;
export type CreatureId = keyof typeof CREATURES;

/** Who each crew member is: they double as MIMO's personalities. */
export const PROFILES: Record<CrewId, { vibe: string; line: string; likes: string; superpower: string }> = {
  mimo: {
    vibe: "Friendly",
    line: "Hi! Bring me anything. We’ll figure it out together.",
    likes: "Good questions, bad puns",
    superpower: "Explaining anything",
  },
  pebble: {
    vibe: "Focused",
    line: "Three steps. No fluff. Start with the first one.",
    likes: "Short answers, quiet rooms",
    superpower: "Cutting to the point",
  },
  flick: {
    vibe: "Playful",
    line: "Ooh, what if we made it rhyme? Or a musical?",
    likes: "Wild ideas, bright colours",
    superpower: "Ten ideas a minute",
  },
  moon: {
    vibe: "Calm",
    line: "No rush. Let’s take this one small piece at a time.",
    likes: "Late-night thoughts, deep breaths",
    superpower: "Making big things feel small",
  },
  boot: {
    vibe: "Go-getter",
    line: "Right, here’s the plan. Snack breaks included.",
    likes: "Plans, lists, momentum",
    superpower: "Turning ideas into to-dos",
  },
};
