/* "MIMO Labs. For the curious." — a 19.5 s spot for the experimental space.
 *
 *  0.0–2.0  On ink, a lime porthole. Scoop's face fills it, looking around. The porthole opens up.
 *  2.0–4.0  "MIMO Labs" rises, a lime swash, "For the curious." Scoop hops.
 *  4.0–11.5 Five experiments, one panel each, each with its own family member:
 *           Bean changes colour, Puddle's voice bars, Drip gets clicked, Lemon gets an EARLY stamp, Nib's sliders.
 * 11.5–15.0 "Free on every plan." The whole family pops in. "Even MIMO Free."
 * 15.0–19.5 Lockup: Mimo, the wordmark, a LABS badge, the line and the /labs URL. Scoop winks from the corner.
 *
 * Music markers (dive, irisEnd, chatOut, freeOut, mergeEnd, finalHop) tell audio.py where its sections change. */
(function () {
  const K = window.KIT;
  const { W, H, V, E, C, CRE, el, show, prog, lerp, clamp, wob, hop, merge, blinkAt, idleBlink, look, popIn, popOut, wordState, Words, Swash, Creature } = K;

  /* ---------------- timeline (120 BPM) ---------------- */
  const T = {
    end: 19.5,
    peek: 0.2, lookL: 0.6, lookR: 0.95, blink: 1.25, open: 1.5, openEnd: 2.0,
    w1: 2.0, w2: 2.5, swash: 2.6, sub: 3.0, scoopHop: 3.5, s1Out: 3.85,
    exp: 4.0, expDur: 1.5,
    free: 11.5, free2: 11.75, pops: 12.0, popStep: 0.08, freeChip: 13.5, ripple: 14.0, s3Out: 14.6,
    land: 15.0, word: 15.75, badge: 16.2, tagline: 16.5, url: 17.0, finalHop: 17.5, wink: 18.25, peekIn: 17.8,
  };
  Object.assign(T, { dive: 11.5, irisEnd: 11.5, chatOut: 11.5, freeOut: 15.0, mergeEnd: 15.5 });

  const EXPS = [
    { id: "bean", label: ["New", "personalities"], bg: "#FFE4F1" },
    { id: "puddle", label: ["Voice", "experiments"], bg: "#D5F5F0" },
    { id: "drip", label: ["New", "ways", "to", "interact"], bg: "#FFE8D9" },
    { id: "lemon", label: ["Early", "features"], bg: "#FFF3C4" },
    { id: "nib", label: ["Experimental", "models"], bg: "#ECE4FF" },
  ];
  const ET = (i) => T.exp + i * T.expDur;

  const CUES = [];
  const cue = (t, sfx, o = {}) => CUES.push({ t: +t.toFixed(4), sfx, ...o });
  cue(T.peek, "blip");
  cue(T.lookL, "tick", { pan: -0.4 });
  cue(T.lookR, "tick", { pan: 0.4 });
  cue(T.blink, "blip");
  cue(T.open, "whoosh", { dur: 0.5, dir: "out" });
  cue(T.openEnd, "thump");
  cue(T.w1, "word", { note: 0 });
  cue(T.w2, "word", { note: 7 });
  cue(T.swash, "swish", { dur: 0.35 });
  cue(T.sub, "word", { note: 4, gain: 0.6 });
  cue(T.scoopHop + 0.4, "boing", { note: 0 });
  EXPS.forEach((x, i) => {
    const t0 = ET(i);
    cue(t0 - 0.05, "whoosh", { dur: 0.35, dir: "in", gain: 0.6 });
    cue(t0 + 0.2, "pop", { note: [0, 4, 7, 9, 12][i], pan: V ? 0 : 0.4 });
    cue(t0 + 0.35, "word", { note: [0, 4, 7, 9, 12][i], gain: 0.5 });
  });
  for (let k = 0; k < 4; k++) cue(ET(0) + 0.6 + k * 0.2, "blip", { note: k * 3, gain: 0.5 });
  cue(ET(2) + 0.85, "key", { seed: 5, gain: 1.6 });
  cue(ET(2) + 0.9, "boing", { note: 5, gain: 0.7 });
  cue(ET(3) + 0.75, "thump", { gain: 0.7 });
  cue(ET(3) + 0.78, "ding", { note: 12, gain: 0.7 });
  [0, 1, 2].forEach((k) => cue(ET(4) + 0.55 + k * 0.18, "tick", { pan: k - 1 }));
  cue(T.free, "word", { note: 0 });
  cue(T.free2, "word", { note: 7 });
  const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28];
  for (let i = 0; i < 13; i++) cue(T.pops + i * T.popStep, "pop", { note: scale[i], pan: ((i * 7) % 13) / 6.5 - 1, gain: 0.7 });
  cue(T.freeChip, "pop", { note: 12, gain: 0.7 });
  cue(T.ripple + 0.4, "boing", { note: 0, gain: 0.6 });
  cue(T.s3Out, "riser", { dur: T.mergeEnd - T.s3Out });
  cue(T.mergeEnd, "impact");
  for (let i = 0; i < 4; i++) cue(T.word + i * 0.08, "key", { seed: 90 + i, gain: 1.4 });
  cue(T.badge, "pop", { note: 9 });
  cue(T.tagline, "word", { note: 4, gain: 0.5 });
  cue(T.url, "pop", { note: 12, gain: 0.6 });
  cue(T.peekIn, "pop", { note: 16, gain: 0.5, pan: 0.6 });
  cue(T.finalHop + 0.4, "chime");
  cue(T.wink, "blip", { gain: 0.6 });
  window.TIMELINE = { T };
  window.CUES = CUES;
  window.VO = [];

  /* ---------------- layout ---------------- */
  const L = V
    ? {
        port: { x: 540, y: 860, r: 330 },
        scoop: { x: 540, y: 1640, size: 560 },
        title: { x: 0, y: 330, fs: 160, maxW: 960 }, sub: { y: 560, fs: 76 },
        exp: { kx: 84, ky: 180, lx: 84, ly: 270, fs: 128, maxW: 912, cx: 540, cy: 1560, size: 640 },
        free: { y: 780, fs: 130, maxW: 960 }, chipY: 1110,
        uni: [[150, 460, 200], [420, 420, 220], [690, 450, 190], [940, 470, 200], [140, 1450, 200], [400, 1480, 220], [660, 1440, 190], [920, 1470, 210], [200, 1820, 210], [480, 1850, 240], [760, 1830, 220], [960, 1780, 160], [110, 1590, 150]],
        lock: { size: 320, wordY: 780, fs: 170, tagY: 1060, tagFs: 54, urlY: 1200, urlFs: 38, peek: { x: 900, y: 1990, size: 420 } },
      }
    : {
        port: { x: 960, y: 540, r: 330 },
        scoop: { x: 1460, y: 1010, size: 520 },
        title: { x: 140, y: 300, fs: 170, maxW: 1100 }, sub: { y: 560, fs: 76 },
        exp: { kx: 140, ky: 260, lx: 140, ly: 350, fs: 120, maxW: 1000, cx: 1460, cy: 960, size: 560 },
        free: { y: 380, fs: 120, maxW: 1300 }, chipY: 680,
        uni: [[170, 330, 180], [430, 270, 190], [1490, 280, 180], [1750, 330, 180], [140, 700, 170], [1780, 690, 170], [330, 1010, 190], [600, 1050, 200], [870, 1040, 180], [1100, 1060, 200], [1340, 1030, 190], [1600, 1050, 190], [1110, 260, 160]],
        lock: { size: 290, wordY: 430, fs: 170, tagY: 660, tagFs: 50, urlY: 780, urlFs: 34, peek: { x: 1740, y: 1170, size: 380 } },
      };
  if (!V) L.title.align = "left";

  /* ---------------- build ---------------- */
  const stage = K.stage;
  const ink = el("div", "abs", stage, { width: W + "px", height: H + "px", background: C.INK });
  const s1 = el("div", "abs", stage, { width: W + "px", height: H + "px", background: "#E0F2FE" });
  const panels = EXPS.map((x) => el("div", "abs", stage, { width: W + "px", height: H + "px", background: x.bg }));
  const s3 = el("div", "abs", stage, { width: W + "px", height: H + "px", background: "#fff" });
  const s4 = el("div", "abs", stage, { width: W + "px", height: H + "px", background: "#fff" });

  // 1 · the porthole
  const ring = el("div", "abs", stage, { borderRadius: "50%", border: `${V ? 22 : 20}px solid ${C.LIME}`, boxSizing: "border-box" });
  const cam = el("div", "abs", s1);
  const scoop = new Creature("scoop", cam);
  const title = Words(s1, [["MIMO", "Labs"]], { x: V ? 0 : L.title.x, y: L.title.y, fs: L.title.fs, align: V ? "center" : "left", width: V ? W : undefined });
  const titleSwash = Swash(title.words[1].line, title.words[1]);
  const sub = Words(s1, [["For", "the", "curious."]], { x: V ? 0 : L.title.x + 8, y: L.sub.y, fs: L.sub.fs, align: V ? "center" : "left", width: V ? W : undefined, cls: "body", style: { fontWeight: 800 } });

  // 2 · experiments
  const exps = EXPS.map((x, i) => {
    const p = panels[i];
    const kick = el("div", "abs body", p, { left: L.exp.kx + "px", top: L.exp.ky + "px", fontWeight: 800, fontSize: (V ? 34 : 30) + "px", background: C.INK, color: C.LIME, padding: "0.36em 0.8em", borderRadius: "999px", whiteSpace: "nowrap", fontFamily: "Unbounded", transformOrigin: "0 50%" });
    kick.textContent = `Experiment 0${i + 1}`;
    const lines = x.label.length > 2 ? [x.label.slice(0, 2), x.label.slice(2)] : [[x.label[0]], [x.label[1]]];
    const label = Words(p, lines, { x: L.exp.lx, y: L.exp.ly, fs: L.exp.fs });
    return { ...x, p, kick, label, c: new Creature(x.id, p), i };
  });
  // Bean tries on other colours
  const BEAN_COLS = ["#FF4FA3", "#8055E8", "#C6FF00", "#14B8A6", "#FF7A2F", "#38BDF8", "#FF4FA3"];
  // Puddle's voice bars
  const bars = el("div", "abs", panels[1], { display: "flex", alignItems: "center", gap: (V ? 18 : 16) + "px" });
  const barEls = Array.from({ length: 7 }, () => el("div", "", bars, { width: (V ? 26 : 24) + "px", height: "40px", background: C.INK, borderRadius: "999px" }));
  // a cursor clicks Drip
  const cursor = el("div", "abs", panels[2], { width: "90px", height: "90px" });
  cursor.innerHTML = `<svg viewBox="0 0 24 24" width="90" height="90"><path d="M4 2l15 9-7 1.6L8.6 20z" fill="${C.INK}" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
  const ripple = el("div", "abs", panels[2], { borderRadius: "50%", border: `8px solid ${C.INK}`, boxSizing: "border-box" });
  // EARLY stamp for Lemon
  const stamp = el("div", "abs", panels[3], { fontFamily: "Unbounded", fontWeight: 800, fontSize: (V ? 64 : 58) + "px", color: C.INK, background: C.LIME, padding: "0.3em 0.7em", borderRadius: "28px", whiteSpace: "nowrap", transformOrigin: "50% 50%", letterSpacing: "-0.02em" });
  stamp.textContent = "EARLY";
  // Nib's sliders
  const sliders = el("div", "abs", panels[4], { display: "flex", flexDirection: "column", gap: (V ? 34 : 30) + "px" });
  const knobs = Array.from({ length: 3 }, () => {
    const tr = el("div", "", sliders, { position: "relative", width: (V ? 360 : 320) + "px", height: "14px", background: "rgba(32,22,51,0.15)", borderRadius: "999px" });
    const fill = el("div", "", tr, { position: "absolute", left: 0, top: 0, height: "100%", background: C.PS, borderRadius: "999px" });
    const k = el("div", "", tr, { position: "absolute", top: "-17px", width: "48px", height: "48px", background: C.INK, borderRadius: "50%" });
    return { tr, fill, k };
  });

  // 3 · free on every plan
  const free = Words(s3, [["Free", "on"], ["every", "plan."]], { x: 0, y: L.free.y, fs: L.free.fs, align: "center", width: W });
  const freeSwash = Swash(free.words[2].line, free.words[2]);
  const chip = el("div", "abs body", s3, { fontWeight: 800, fontSize: (V ? 46 : 42) + "px", background: C.PS, color: "#fff", padding: "0.4em 0.9em", borderRadius: "999px", whiteSpace: "nowrap", fontFamily: "Unbounded", transformOrigin: "50% 50%" });
  chip.textContent = "Even MIMO Free";
  const UNI = ["nib", "flick", "drip", "bean", "lemon", "wedge", "pebble", "puddle", "tofu", "moon", "boot", "peanut", "mimo"];
  const uni = UNI.map((id, i) => ({ c: new Creature(id, s3), x: L.uni[i][0], y: L.uni[i][1], size: L.uni[i][2], i }));

  // 4 · lockup
  const mimo = new Creature("mimo", s4);
  const wordmark = Words(s4, [["m", "i", "m", "o"]], { x: 0, y: 0, fs: L.lock.fs, style: { letterSpacing: "-0.05em" } });
  wordmark.box.querySelectorAll(".line")[0].childNodes.forEach((n) => n.nodeType === 3 && (n.textContent = ""));
  const badge = el("div", "abs", s4, { fontFamily: "Unbounded", fontWeight: 800, fontSize: L.lock.fs * 0.26 + "px", color: C.INK, background: C.LIME, padding: "0.3em 0.65em", borderRadius: "999px", whiteSpace: "nowrap", transformOrigin: "50% 50%" });
  badge.textContent = "LABS";
  const tagline = Words(s4, [["Try", "tomorrow's", "MIMO", "today."]], { x: 0, y: L.lock.tagY, fs: L.lock.tagFs, align: "center", width: W, cls: "body", style: { fontWeight: 700 } });
  const url = el("div", "abs", s4, { fontFamily: "Unbounded", fontWeight: 600, fontSize: L.lock.urlFs + "px", color: C.INK, background: C.LIME, borderRadius: "999px", padding: "0.5em 1.1em", whiteSpace: "nowrap", letterSpacing: "-0.01em", transformOrigin: "50% 50%" });
  url.textContent = "peppybug.github.io/mimo/labs";
  const peeker = new Creature("scoop", s4);

  /* ---------------- measure ---------------- */
  const M = {};
  function measure() {
    title.fit(L.title.maxW);
    titleSwash.place();
    exps.forEach((x) => x.label.fit(L.exp.maxW));
    free.fit(L.free.maxW);
    freeSwash.place();
    tagline.fit(W - 120);
    M.chipW = chip.getBoundingClientRect().width;
    M.urlW = url.getBoundingClientRect().width;
    const wm = wordmark.box.getBoundingClientRect();
    M.wordW = wm.width; M.wordH = wm.height;
    M.badgeW = badge.getBoundingClientRect().width;
    M.stampW = stamp.getBoundingClientRect().width; M.stampH = stamp.getBoundingClientRect().height;
    M.barsW = bars.getBoundingClientRect().width;
    M.sliderW = sliders.getBoundingClientRect().width;
  }

  /* ---------------- render ---------------- */
  function render(t) {
    /* 1 · porthole → title */
    const op = E.inOutQuint(prog(t, T.open, T.openEnd));
    const R = lerp(L.port.r * popIn(t, T.peek - 0.15, 0.45, 1.6), Math.hypot(W, H), op);
    show(s1, t < ET(0) + 0.4);
    s1.style.clipPath = `circle(${R.toFixed(1)}px at ${L.port.x}px ${L.port.y}px)`;
    const rs = popIn(t, T.peek - 0.15, 0.45, 1.6);
    show(ring, t < T.openEnd && rs > 0.01);
    const rr = Math.max(0, R + (V ? 11 : 10));
    Object.assign(ring.style, { width: rr * 2 + "px", height: rr * 2 + "px", transform: `translate(${L.port.x - rr}px,${L.port.y - rr}px)`, opacity: 1 - op });

    if (t < ET(0) + 0.4) {
      // camera: start on Scoop's face, pull back to the full shot
      const sz = L.scoop.size;
      const faceY = L.scoop.y - sz * 0.55;
      const z = lerp(1.6, 1, op);
      const fx = lerp(L.scoop.x, L.port.x, op), fy = lerp(faceY, L.port.y, op);
      let st = hop(t, T.scoopHop, 0.42, sz * 0.3);
      const out = E.inBack(prog(t, T.s1Out, T.s1Out + 0.35));
      let mood = t < T.openEnd ? "thinking" : t < T.scoopHop - 0.1 ? "hi" : "happy";
      if (t >= T.blink - 0.1 && t < T.blink + 0.1) mood = "hi";
      const l = look(t, [[T.peek, 0, 0], [T.lookL, -6, -1], [T.lookR, 6, -1], [T.blink - 0.1, 0, 2], [T.w1 + 0.1, V ? 0 : -6, -6], [T.sub, V ? 0 : -6, -2], [T.scoopHop + 0.5, 0, 0]]);
      scoop.set({ x: L.scoop.x, y: L.scoop.y + out * H * 0.6, size: sz, ...st, mood, lx: l[0], ly: l[1], blink: blinkAt(t, T.blink) + blinkAt(t, 3.0) });
      // camera: zoomed on Scoop's face inside the porthole, pulling back as it opens
      cam.style.transform = `translate(${L.port.x}px,${L.port.y}px) scale(${z.toFixed(4)}) translate(${(-fx).toFixed(2)}px,${(-fy).toFixed(2)}px)`;
      wordState(title.words[0], t, T.w1, T.s1Out);
      wordState(title.words[1], t, T.w2, T.s1Out + 0.04);
      titleSwash.set(E.inOutCubic(prog(t, T.swash, T.swash + 0.34)) * (t < T.s1Out + 0.1 ? 1 : 0));
      sub.words.forEach((w, i) => wordState(w, t, T.sub + i * 0.08, T.s1Out + 0.06));
    }

    /* 2 · experiments: each panel wipes in from the right */
    exps.forEach((x) => {
      const t0 = ET(x.i), t1 = t0 + T.expDur;
      const on = t >= t0 - 0.35 && t < t1 + 0.35 + (x.i === 4 ? 0.2 : 0);
      show(x.p, on);
      if (!on) return;
      const wipe = E.inOutCubic(prog(t, t0 - 0.35, t0));
      x.p.style.clipPath = `inset(0 0 0 ${((1 - wipe) * 100).toFixed(2)}%)`;
      const k = popIn(t, t0 + 0.05, 0.35, 1.8);
      x.kick.style.transform = `scale(${k})`;
      x.label.words.forEach((w, j) => wordState(w, t, t0 + 0.12 + j * 0.08, null));
      const sz = L.exp.size;
      let st = merge({ dy: Math.sin(t * 3 + x.i) * 6, sx: 1, sy: 1 }, hop(t, t0 + 1.0, 0.36, sz * 0.18));
      const s = popIn(t, t0 + 0.15, 0.45, 2);
      let mood = t < t0 + 0.45 ? "surprised" : st.air ? "happy" : "hi";
      let lx = 0, ly = 0, rot = (1 - s) * -20;
      const cx = L.exp.cx, cy = L.exp.cy;

      if (x.i === 0) {
        // colours change on the beat
        const n = clamp(Math.floor((t - (t0 + 0.6)) / 0.2) + 1, 0, BEAN_COLS.length - 1);
        x.c.body.firstChild.setAttribute("fill", BEAN_COLS[n]);
        const sw = [0, 1, 2, 3].reduce((a, q) => a + wob(t, t0 + 0.6 + q * 0.2, 5, 10), 0);
        st.sx *= 1 + 0.12 * sw; st.sy *= 1 - 0.1 * sw;
        if (t > t0 + 0.6 && t < t0 + 1.4) mood = ["happy", "surprised", "thinking", "happy"][clamp(Math.floor((t - t0 - 0.6) / 0.2), 0, 3)];
      }
      if (x.i === 1) {
        const bx = V ? cx - M.barsW / 2 : cx - sz * 0.55 - M.barsW;
        const by = V ? cy - sz * 1.05 : cy - sz * 0.4;
        bars.style.transform = `translate(${bx}px,${by}px)`;
        const amp = popIn(t, t0 + 0.5, 0.3, 1.2);
        barEls.forEach((b, j) => (b.style.height = (24 + amp * 130 * Math.abs(Math.sin(t * 7.5 + j * 0.9) * Math.sin(t * 3.1 + j * 1.7))).toFixed(1) + "px"));
        if (t > t0 + 0.5) mood = (t * 4) % 1 < 0.5 ? "happy" : "hi";
        lx = V ? 0 : -4; ly = V ? -5 : 0;
      }
      if (x.i === 2) {
        const click = t0 + 0.85;
        const from = [cx + sz * 0.75, cy + sz * 0.25], to = [cx + sz * 0.12, cy - sz * 0.45];
        const p = E.inOutCubic(prog(t, t0 + 0.3, click));
        const press = t > click && t < click + 0.15 ? 0.85 : 1;
        cursor.style.transform = `translate(${lerp(from[0], to[0], p)}px,${lerp(from[1], to[1], p)}px) scale(${press})`;
        const pr = prog(t, click, click + 0.5);
        show(ripple, pr > 0 && pr < 1);
        const rr = 40 + pr * 220;
        Object.assign(ripple.style, { width: rr * 2 + "px", height: rr * 2 + "px", transform: `translate(${to[0] - rr + 8}px,${to[1] - rr + 8}px)`, opacity: 1 - pr });
        const sq = wob(t, click, 3.5, 6);
        st.sx *= 1 + 0.2 * sq; st.sy *= 1 - 0.22 * sq;
        if (t > click) mood = "surprised";
        if (t > click + 0.4) mood = "happy";
        lx = 5; ly = -2;
      }
      if (x.i === 3) {
        const hit = t0 + 0.75;
        const sp = t < hit ? 0 : E.outBack(prog(t, hit, hit + 0.3), 2.4);
        const big = 1 + (1 - E.outCubic(prog(t, hit - 0.25, hit))) * 2.5;
        show(stamp, t > hit - 0.25);
        const s0 = t < hit ? big : sp;
        stamp.style.opacity = t < hit ? prog(t, hit - 0.25, hit - 0.1) : 1;
        stamp.style.transform = `translate(${cx + sz * 0.2 - M.stampW / 2}px,${cy - sz * 0.95 - M.stampH / 2}px) rotate(-12deg) scale(${s0})`;
        const sq = wob(t, hit, 3, 6);
        st.sx *= 1 + 0.18 * sq; st.sy *= 1 - 0.2 * sq;
        if (t > hit) mood = "happy";
      }
      if (x.i === 4) {
        const sx0 = V ? cx - M.sliderW / 2 : cx - sz * 0.55 - M.sliderW;
        const sy0 = V ? cy - sz * 1.1 : cy - sz * 0.5;
        sliders.style.transform = `translate(${sx0}px,${sy0}px)`;
        knobs.forEach((kb, j) => {
          const a = 0.2 + 0.25 * j, b = [0.85, 0.35, 0.7][j];
          const v = lerp(a, b, E.inOutCubic(prog(t, t0 + 0.55 + j * 0.18, t0 + 0.9 + j * 0.18)));
          const w = V ? 360 : 320;
          kb.k.style.left = v * w - 24 + "px";
          kb.fill.style.width = v * w + "px";
        });
        mood = t < t0 + 1.2 ? "thinking" : "happy";
        lx = V ? 0 : -5; ly = -4;
      }
      x.c.set({ x: cx, y: cy, size: sz, scale: s, rot, ...st, mood, lx, ly, blink: idleBlink(t, x.i + 3) });
    });

    /* 3 · free on every plan */
    show(s3, t >= T.free - 0.35 && t < T.mergeEnd + 0.1);
    if (t >= T.free - 0.35 && t < T.mergeEnd + 0.1) {
      const wipe = E.inOutCubic(prog(t, T.free - 0.35, T.free));
      s3.style.clipPath = `inset(0 0 0 ${((1 - wipe) * 100).toFixed(2)}%)`;
      [0, 1, 2, 3].forEach((i) => wordState(free.words[i], t, [T.free, T.free + 0.12, T.free2, T.free2 + 0.12][i], T.s3Out + i * 0.04));
      freeSwash.set(E.inOutCubic(prog(t, T.free2 + 0.15, T.free2 + 0.5)) * (t < T.s3Out + 0.1 ? 1 : 0));
      const cs = popIn(t, T.freeChip) * popOut(t, T.s3Out);
      show(chip, cs > 0.01);
      chip.style.transform = `translate(${W / 2 - M.chipW / 2}px,${L.chipY}px) scale(${cs})`;
      uni.forEach((u) => {
        const t0 = T.pops + u.i * T.popStep;
        const s = popIn(t, t0) * (1 - E.inBack(prog(t, T.s3Out + (u.i % 5) * 0.03, T.s3Out + 0.35 + (u.i % 5) * 0.03)));
        if (s <= 0.001) return u.c.hide();
        let st = merge({ dy: Math.sin(t * 2.2 + u.i * 1.3) * u.size * 0.015, sx: 1, sy: 1 }, hop(t, T.ripple + (u.x / W) * 0.3, 0.36, u.size * 0.24));
        const mood = t < t0 + 0.35 ? "surprised" : st.air ? "happy" : "hi";
        u.c.set({ x: u.x, y: u.y, size: u.size, scale: s, rot: (1 - s) * (u.i % 2 ? 24 : -24), ...st, mood, lx: (W / 2 - u.x) / 120, ly: (L.free.y + 150 - u.y) / 160, blink: idleBlink(t, u.i + 11) });
      });
    }

    /* 4 · lockup */
    show(s4, t >= T.s3Out);
    if (t >= T.s3Out) {
      const lk = L.lock;
      const gap = lk.size * 0.05, total = lk.size * 0.7 + gap + M.wordW;
      const fall = E.inCubic(prog(t, T.s3Out + 0.3, T.mergeEnd));
      let x = W / 2, y = lerp(-lk.size * 0.3, lk.wordY + 160, fall), size = lk.size * 1.2;
      let st = { dy: 0, sx: 1, sy: 1 }, mood = "surprised";
      if (t >= T.mergeEnd) {
        const w = wob(t, T.mergeEnd, 3, 5);
        st = { dy: 0, sx: 1 + 0.22 * w, sy: 1 - 0.26 * w };
        const p = E.inOutCubic(prog(t, T.word - 0.2, T.word + 0.35));
        x = lerp(W / 2, W / 2 - total / 2 + lk.size * 0.35, p);
        y = lerp(lk.wordY + 160, lk.wordY + M.wordH * 0.32, p);
        size = lerp(lk.size * 1.2, lk.size, p);
        st = merge(st, hop(t, T.finalHop, 0.4, lk.size * 0.3));
        mood = t < T.mergeEnd + 0.35 || st.air || (t >= T.finalHop && t < T.finalHop + 0.6) ? "happy" : "hi";
        if (t >= T.wink && t < T.wink + 0.55) mood = "wink";
      }
      const l = look(t, [[T.word + 0.1, 5, 1], [T.badge, 6, -3], [T.tagline, 2, 5], [T.peekIn + 0.1, 6, 6], [T.finalHop + 0.6, 0, 0]]);
      if (t >= T.s3Out + 0.3) mimo.set({ x, y, size, ...st, mood, lx: l[0], ly: l[1], blink: blinkAt(t, T.mergeEnd + 1.4) + blinkAt(t, T.end - 0.5) });
      else mimo.hide();
      const wx = W / 2 - total / 2 + lk.size * 0.7 + gap, wy = lk.wordY - M.wordH * 0.5;
      wordmark.box.style.left = wx + "px";
      wordmark.box.style.top = wy + "px";
      wordmark.words.forEach((w, i) => wordState(w, t, T.word + i * 0.08, null, 0.5));
      const bs = popIn(t, T.badge, 0.45, 2.4);
      show(badge, bs > 0.01);
      badge.style.transform = `translate(${wx + M.wordW - M.badgeW * 0.55}px,${wy - M.wordH * 0.05}px) rotate(8deg) scale(${bs})`;
      tagline.words.forEach((w, i) => wordState(w, t, T.tagline + i * 0.08, null));
      const us = popIn(t, T.url, 0.45, 2);
      show(url, us > 0.01);
      url.style.transform = `translate(${W / 2 - M.urlW / 2}px,${lk.urlY}px) scale(${us})`;
      // Scoop peeks in from the corner and winks
      const pi = E.outBack(prog(t, T.peekIn, T.peekIn + 0.5), 1.6);
      if (pi > 0) {
        const pk = lk.peek;
        const wnk = t >= T.wink + 0.1 && t < T.wink + 0.65;
        peeker.set({ x: pk.x, y: pk.y + (1 - pi) * pk.size * 0.8, size: pk.size, rot: -14, mood: wnk ? "wink" : "happy", lx: -5, ly: -5, blink: 0 });
      } else peeker.hide();
    }
  }

  K.start(render, measure);
})();
