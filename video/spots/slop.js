/* "Not slop." A 21.5 s spot for people who think all AI is slop. It agrees with them first, then shows the difference.
 *
 *  0.0–5.0  On flat grey: "It's all AI slop." Generic AI phrases fall and pile up. Mimo looks at them. "Honestly? Fair."
 *  5.0–8.5  Mimo hops, the pile is knocked off screen, the world turns white: "So we're building MIMO differently."
 *  8.5–13.0 On lavender: three habits struck through and replaced. Confident nonsense → honest about its limits, and so on.
 * 13.0–17.1 On ink: "Made by people who sweat the details." "Still think it's slop?"
 * 17.1–21.5 Lockup: Mimo, the wordmark, "AI, made with care.", "Coming soon" and the family.
 *
 * No URL anywhere. Music markers (dive, irisEnd, chatOut, freeOut, mergeEnd, finalHop) are read by audio.py. */
(function () {
  const K = window.KIT;
  const { W, H, V, E, C, el, show, prog, lerp, clamp, wob, hop, merge, blinkAt, idleBlink, look, popIn, wordState, Words, Swash, Creature } = K;
  const GREY = "#E9E7EE", GREY_INK = "#8C8798";

  /* ---------------- timeline (120 BPM) ---------------- */
  const T = {
    end: 21.5,
    q1: 0.5, slop0: 1.25, slopStep: 0.22, fair: 3.5, fair2: 4.0,
    blast: 5.0, d1: 5.75, s2Out: 8.1,
    r0: 8.75, rStep: 1.35, strikeAt: 0.4, fixAt: 0.7, s3Out: 12.75,
    m1: 13.25, m2: 13.75, still: 15.5, s4Out: 17.1,
    word: 18.25, tagline: 18.75, chip: 19.25, fam: 19.5, finalHop: 20.0, wink: 20.75,
  };
  Object.assign(T, { dive: 8.5, irisEnd: 8.5, chatOut: 13.0, freeOut: 17.0, mergeEnd: 18.0 });

  const SLOP = ["As an AI language model…", "Let's delve into it!", "✨ Unlock your potential ✨", "In today's fast-paced world", "Great question!", "I hope this helps!", "Certainly! Here's a list:", "A rich tapestry of…", "Game-changer.", "Elevate your workflow"];
  const ROWS = [
    { old: "Confident nonsense", fix: [["Honest", "about"], ["its", "limits."]], who: "pebble" },
    { old: "Endless filler", fix: [["Straight"], ["answers."]], who: "flick" },
    { old: "Acts behind your back", fix: [["Asks", "before"], ["it", "acts."]], who: "boot" },
  ];

  const CUES = [];
  const cue = (t, sfx, o = {}) => CUES.push({ t: +t.toFixed(4), sfx, ...o });
  [0, 1, 2, 3, 4].forEach((i) => cue(T.q1 + i * 0.1, "word", { note: [0, 0, -2, -4, -5][i], gain: 0.5 }));
  SLOP.forEach((_, i) => cue(T.slop0 + i * T.slopStep + 0.25, "thump", { gain: 0.35 }));
  cue(T.fair, "word", { note: 4 });
  cue(T.fair2, "word", { note: 7 });
  cue(T.blast - 0.15, "boing", { note: 0 });
  cue(T.blast, "impact");
  cue(T.blast + 0.05, "whoosh", { dur: 0.6, dir: "out" });
  [0, 1, 2, 3, 4].forEach((i) => cue(T.d1 + i * 0.15, "word", { note: [0, 4, 7, 9, 12][i], gain: 0.6 }));
  cue(T.s2Out, "whoosh", { dur: 0.4, dir: "up" });
  ROWS.forEach((_, i) => {
    const t0 = T.r0 + i * T.rStep;
    cue(t0, "word", { note: -5, gain: 0.5 });
    cue(t0 + T.strikeAt, "scribble", { dur: 0.3 });
    cue(t0 + T.fixAt, "ding", { note: [7, 9, 12][i] });
    cue(t0 + T.fixAt + 0.2, "pop", { note: [12, 14, 16][i], pan: 0.4 });
  });
  cue(T.s3Out, "whoosh", { dur: 0.4, dir: "down" });
  [0, 1, 2].forEach((i) => cue(T.m1 + i * 0.12, "word", { note: [0, 4, 7][i], gain: 0.6 }));
  [0, 1, 2, 3].forEach((i) => cue(T.m2 + i * 0.12, "word", { note: [4, 7, 9, 12][i], gain: 0.6 }));
  cue(T.m2 + 0.9, "swish", { dur: 0.35 });
  cue(T.still, "word", { note: 12, gain: 0.7 });
  cue(T.still + 0.7, "blip", { gain: 0.6 });
  cue(T.s4Out, "riser", { dur: T.mergeEnd - T.s4Out });
  cue(T.mergeEnd, "impact");
  for (let i = 0; i < 4; i++) cue(T.word + i * 0.08, "key", { seed: 110 + i, gain: 1.4 });
  cue(T.tagline, "word", { note: 4, gain: 0.5 });
  cue(T.chip, "pop", { note: 12, gain: 0.6 });
  for (let i = 0; i < 13; i++) cue(T.fam + i * 0.03, "blip", { gain: 0.22, pan: i / 6 - 1, note: i });
  cue(T.finalHop + 0.4, "chime");
  cue(T.wink, "blip", { gain: 0.6 });
  window.TIMELINE = { T };
  window.CUES = CUES;
  window.VO = [];

  /* ---------------- layout ---------------- */
  const L = V
    ? {
        q: { x: 0, y: 170, fs: 96, maxW: 960 }, fair: { y: 1180, fs: 110, maxW: 960 },
        slop: { fs: 40, area: [70, 470, 1010, 1080] }, mimo1: { x: 540, y: 1960, size: 560 },
        d: { x: 0, y: 620, fs: 120, maxW: 960 }, mimo2: { x: 540, y: 1600, size: 380 },
        rows: { x: 84, y0: 250, dy: 520, oldFs: 52, fixFs: 104, fixMaxW: 720, who: { x: 930, size: 190, dy: 300 } },
        m: { x: 0, y: 500, fs: 140, maxW: 960, align: "center" }, still: { y: 1100, fs: 64 }, mimo4: { x: 540, y: 1700, size: 340 },
        lock: { mimoY: 760, size: 330, wordY: 800, fs: 170, tagY: 1080, tagFs: 60, chipY: 1220, chipFs: 40, rowY: 1640, rowSize: 88, rowDx: 78 },
      }
    : {
        q: { x: 0, y: 70, fs: 110, maxW: 1700 }, fair: { y: 840, fs: 100, maxW: 1100 },
        slop: { fs: 36, area: [120, 280, 1800, 820] }, mimo1: { x: 1620, y: 1160, size: 460 },
        d: { x: 0, y: 330, fs: 130, maxW: 1700 }, mimo2: { x: 1640, y: 1000, size: 320 },
        rows: { x: 140, y0: 110, dy: 315, oldFs: 42, fixFs: 92, fixMaxW: 1300, oneLine: true, who: { x: 1680, size: 190, dy: 230 } },
        m: { x: 140, y: 300, fs: 130, maxW: 1150, align: "left" }, still: { y: 700, fs: 60 }, mimo4: { x: 1580, y: 1000, size: 360 },
        lock: { mimoY: 380, size: 300, wordY: 400, fs: 180, tagY: 640, tagFs: 56, chipY: 760, chipFs: 36, rowY: 1010, rowSize: 92, rowDx: 110 },
      };

  /* ---------------- build ---------------- */
  const stage = K.stage;
  const layer = (bg) => el("div", "abs", stage, { width: W + "px", height: H + "px", background: bg });
  const bgGrey = layer(GREY), bgWhite = layer("#fff"), bgLav = layer(C.LAV), bgInk = layer(C.INK), bgWhite2 = layer("#fff");
  const s1 = el("div", "abs", stage), s2 = el("div", "abs", stage), s3 = el("div", "abs", stage), s4 = el("div", "abs", stage), s5 = el("div", "abs", stage);

  // 1 · the slop pile
  const q = Words(s1, [["“It's", "all", "AI", "slop.”"]], { x: L.q.x, y: L.q.y, fs: L.q.fs, align: "center", width: W, style: { color: GREY_INK } });
  // deterministic scatter inside the area
  const rnd = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
  const slop = SLOP.map((text, i) => {
    const e = el("div", "abs", s1, { fontFamily: "Arial, Helvetica, sans-serif", fontSize: L.slop.fs + "px", color: "#6d6a75", background: "#fff", border: "3px solid #d4d1da", borderRadius: "14px", padding: "0.45em 0.8em", whiteSpace: "nowrap", transformOrigin: "50% 50%" });
    e.textContent = text;
    return { e, i, rot: (rnd(i, 1) - 0.5) * 22, fx: rnd(i, 2), fy: rnd(i, 3), spin: (rnd(i, 4) - 0.5) * 900, dir: rnd(i, 5) * Math.PI * 2 };
  });
  const fair = Words(s1, [["Honestly?", "Fair."]], { x: 0, y: L.fair.y, fs: L.fair.fs, align: "center", width: W });
  if (!V) { fair.box.style.width = "auto"; fair.box.style.left = "140px"; fair.box.style.textAlign = "left"; }
  const mimo1 = new Creature("mimo", s1);

  // 2 · differently
  const diff = Words(s2, [["So", "we're", "building"], ["MIMO", "differently."]], { x: L.d.x, y: L.d.y, fs: L.d.fs, align: "center", width: W });
  const diffSwash = Swash(diff.words[4].line, diff.words[4]);
  const mimo2 = new Creature("mimo", s2);

  // 3 · struck through and replaced
  const rows = ROWS.map((r, i) => {
    const y = L.rows.y0 + i * L.rows.dy;
    const old = el("div", "abs body", s3, { left: L.rows.x + "px", top: y + "px", fontSize: L.rows.oldFs + "px", fontWeight: 600, color: GREY_INK, whiteSpace: "nowrap" });
    const oldText = el("span", "", old, { position: "relative", display: "inline-block" });
    oldText.textContent = r.old;
    const scrib = el("div", "", oldText, { position: "absolute", left: "-3%", width: "106%", top: "38%", height: "34%" });
    scrib.innerHTML = `<svg viewBox="0 0 300 40" preserveAspectRatio="none" style="width:100%;height:100%;display:block;overflow:visible"><path d="M4 24C60 12 120 30 180 18S270 12 296 22" fill="none" stroke="${C.PS}" stroke-width="9" stroke-linecap="round" pathLength="1" stroke-dasharray="1 1"/></svg>`;
    const lines = L.rows.oneLine ? [r.fix.flat()] : r.fix;
    const fix = Words(s3, lines, { x: L.rows.x, y: y + L.rows.oldFs * 1.5, fs: L.rows.fixFs });
    return { old, path: scrib.querySelector("path"), fix, c: new Creature(r.who, s3), y, i };
  });

  // 4 · made by people
  const made = Words(s4, V ? [["Made", "by", "people"], ["who", "sweat", "the"], ["details."]] : [["Made", "by", "people"], ["who", "sweat", "the", "details."]], { x: L.m.x, y: L.m.y, fs: L.m.fs, align: L.m.align, width: L.m.align === "center" ? W : undefined, style: { color: "#fff" } });
  const detailSwash = Swash(made.words[6].line, made.words[6]);
  const still = Words(s4, [["Still", "think", "it's", "slop?"]], { x: V ? 0 : L.m.x, y: L.still.y, fs: L.still.fs, align: V ? "center" : "left", width: V ? W : undefined, cls: "body", style: { fontWeight: 800, color: C.LIME, whiteSpace: "nowrap" } });
  const mimo4 = new Creature("mimo", s4);

  // 5 · lockup
  const mimo5 = new Creature("mimo", s5);
  const wordmark = Words(s5, [["m", "i", "m", "o"]], { x: 0, y: 0, fs: L.lock.fs, style: { letterSpacing: "-0.05em" } });
  wordmark.box.querySelectorAll(".line")[0].childNodes.forEach((n) => n.nodeType === 3 && (n.textContent = ""));
  const tagline = Words(s5, [["AI,", "made", "with", "care."]], { x: 0, y: L.lock.tagY, fs: L.lock.tagFs, align: "center", width: W, cls: "body", style: { fontWeight: 800 } });
  const chip = el("div", "abs", s5, { fontFamily: "Unbounded", fontWeight: 700, fontSize: L.lock.chipFs + "px", color: C.INK, background: C.LIME, borderRadius: "999px", padding: "0.5em 1.1em", whiteSpace: "nowrap", letterSpacing: "-0.01em", transformOrigin: "50% 50%" });
  chip.textContent = "Coming soon";
  const ROW = ["nib", "wedge", "bean", "flick", "drip", "pebble", "moon", "puddle", "lemon", "boot", "peanut", "scoop", "tofu"];
  const fam = ROW.map((id, i) => ({ c: new Creature(id, s5), i }));

  /* ---------------- measure ---------------- */
  const M = {};
  function measure() {
    q.fit(L.q.maxW);
    fair.fit(L.fair.maxW);
    diff.fit(L.d.maxW);
    diffSwash.place();
    rows.forEach((r) => r.fix.fit(L.rows.fixMaxW));
    made.fit(L.m.maxW);
    detailSwash.place();
    tagline.fit(W - 120);
    const [ax, ay, bx, by] = L.slop.area;
    // a messy grid: one slot each, jittered, so the pile covers the area without hiding itself
    const cols = V ? 2 : 3, rowsN = Math.ceil(slop.length / cols);
    slop.forEach((s) => {
      const b = s.e.getBoundingClientRect();
      s.w = b.width; s.h = b.height;
      const col = s.i % cols, row = Math.floor(s.i / cols);
      const cx = ax + ((col + 0.5) * (bx - ax)) / cols + (s.fx - 0.5) * (V ? 120 : 200) + (row % 2 ? 60 : -60);
      s.x = clamp(cx - s.w / 2, 20, W - s.w - 20);
      s.y = ay + (row * (by - ay - s.h)) / Math.max(1, rowsN - 1) + (s.fy - 0.5) * 40;
    });
    M.chipW = chip.getBoundingClientRect().width;
    const wm = wordmark.box.getBoundingClientRect();
    M.wordW = wm.width; M.wordH = wm.height;
  }

  /* ---------------- render ---------------- */
  function render(t) {
    const wipe = (layerEl, t0, t1) => {
      show(layerEl, t >= t0);
      layerEl.style.clipPath = `inset(${(100 - 100 * E.inOutCubic(prog(t, t0, t1))).toFixed(2)}% 0 0 0)`;
    };
    // the blast opens white from Mimo outwards
    const ir = E.inOutCubic(prog(t, T.blast, T.blast + 0.5));
    show(bgWhite, t >= T.blast);
    bgWhite.style.clipPath = `circle(${(ir * Math.hypot(W, H) * 1.1).toFixed(1)}px at ${L.mimo1.x}px ${L.mimo1.y - L.mimo1.size * 0.5}px)`;
    wipe(bgLav, T.s2Out, T.s2Out + 0.4);
    wipe(bgInk, T.s3Out, T.s3Out + 0.4);
    wipe(bgWhite2, T.s4Out, T.s4Out + 0.4);
    show(s1, t < T.blast + 0.8);
    show(s2, t >= T.blast && t < T.r0 + 0.2);
    show(s3, t >= T.s2Out && t < T.m1 + 0.3);
    show(s4, t >= T.s3Out && t < T.mergeEnd);
    show(s5, t >= T.s4Out);

    /* 1 · slop */
    if (t < T.blast + 0.8) {
      q.words.forEach((w, i) => wordState(w, t, T.q1 + i * 0.1, T.blast - 0.1));
      slop.forEach((s) => {
        const t0 = T.slop0 + s.i * T.slopStep;
        if (t < t0) return show(s.e, false);
        show(s.e, true);
        const fall = E.inCubic(prog(t, t0, t0 + 0.28));
        let y = lerp(-s.h - 40, s.y, fall), x = s.x, rot = s.rot * (1 - 0.3 * wob(t, t0 + 0.28, 3, 7));
        if (t >= t0 + 0.28) y += -12 * wob(t, t0 + 0.28, 3, 8) + 12;
        // the blast: everything flies off, away from Mimo
        const b = prog(t, T.blast, T.blast + 0.7);
        if (b > 0) {
          const dx = s.x + s.w / 2 - L.mimo1.x, dy = s.y - (L.mimo1.y - L.mimo1.size);
          const n = Math.hypot(dx, dy) || 1;
          const f = E.inCubic(b) * Math.max(W, H) * 1.2;
          x += (dx / n) * f; y += (dy / n) * f; rot += s.spin * b;
        }
        s.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${rot.toFixed(2)}deg)`;
      });
      fair.words.forEach((w, i) => wordState(w, t, i ? T.fair2 : T.fair, T.blast - 0.05));
      const up = E.outBack(prog(t, 0.2, 0.7), 1.6);
      const st = merge(hop(t, T.fair2 + 0.25, 0.3, L.mimo1.size * 0.08), hop(t, T.blast - 0.15, 0.5, L.mimo1.size * 0.5));
      // ducks a little every time a phrase lands
      const nudge = slop.reduce((a, s) => a - 0.08 * wob(t, T.slop0 + s.i * T.slopStep + 0.28, 4, 9), 0);
      st.sy *= 1 + nudge; st.sx *= 1 - nudge * 0.6;
      let mood = t < T.slop0 ? "hi" : t < T.fair ? "thinking" : "hi";
      if (t >= T.fair2 + 0.2 && t < T.blast - 0.2) mood = "happy";
      if (t >= T.blast - 0.2) mood = st.air ? "surprised" : "happy";
      const l = look(t, [[0.5, V ? 0 : -6, -6], [T.slop0, V ? -4 : -7, -4], [T.slop0 + 1, V ? 4 : -5, -6], [T.fair, V ? 0 : -6, -2]]);
      mimo1.set({ x: L.mimo1.x, y: lerp(L.mimo1.y + L.mimo1.size * 0.8, L.mimo1.y, up) + E.inCubic(prog(t, T.blast + 0.4, T.blast + 0.8)) * L.mimo1.size, size: L.mimo1.size, ...st, mood, lx: l[0], ly: l[1], blink: blinkAt(t, 2.6) });
    }

    /* 2 · differently */
    if (t >= T.blast && t < T.r0 + 0.2) {
      diff.words.forEach((w, i) => wordState(w, t, T.d1 + i * 0.15, T.s2Out + i * 0.03));
      diffSwash.set(E.inOutCubic(prog(t, T.d1 + 0.8, T.d1 + 1.15)) * (t < T.s2Out + 0.1 ? 1 : 0));
      const inn = E.outBack(prog(t, T.blast + 0.6, T.blast + 1.0), 1.8);
      const out = E.inCubic(prog(t, T.s2Out, T.s2Out + 0.4));
      const st = merge(hop(t, T.d1 + 1.2, 0.38, L.mimo2.size * 0.3), { dy: Math.sin(t * 2.4) * 4, sx: 1, sy: 1, air: false });
      const l = look(t, [[T.blast + 0.6, 0, -6], [T.d1 + 0.8, V ? 3 : -6, -3]]);
      if (inn <= 0.001) mimo2.hide();
      else mimo2.set({ x: L.mimo2.x, y: L.mimo2.y + out * L.mimo2.size, size: L.mimo2.size, scale: inn, ...st, mood: st.air ? "happy" : "hi", lx: l[0], ly: l[1], blink: idleBlink(t, 60) });
    }

    /* 3 · struck through and replaced */
    if (t >= T.s2Out && t < T.m1 + 0.3) {
      rows.forEach((r) => {
        const t0 = T.r0 + r.i * T.rStep;
        const oi = E.outCubic(prog(t, t0, t0 + 0.3)), oo = E.inCubic(prog(t, T.s3Out + r.i * 0.04, T.s3Out + 0.3 + r.i * 0.04));
        show(r.old, t >= t0);
        r.old.style.opacity = oi * (1 - oo);
        r.old.style.transform = `translateY(${((1 - oi) * 30 - oo * 30).toFixed(1)}px)`;
        r.path.style.strokeDashoffset = 1 - E.inOutCubic(prog(t, t0 + T.strikeAt, t0 + T.strikeAt + 0.3));
        r.fix.words.forEach((w, j) => wordState(w, t, t0 + T.fixAt + j * 0.08, T.s3Out + r.i * 0.04));
        const s = popIn(t, t0 + T.fixAt + 0.2) * (1 - E.inBack(prog(t, T.s3Out + r.i * 0.04, T.s3Out + 0.3 + r.i * 0.04)));
        if (s <= 0.001) return r.c.hide();
        const st = merge({ dy: Math.sin(t * 2.3 + r.i) * 4, sx: 1, sy: 1, air: false }, hop(t, t0 + T.fixAt + 0.6, 0.34, 40));
        r.c.set({ x: L.rows.who.x, y: r.y + L.rows.who.dy, size: L.rows.who.size, scale: s, rot: (1 - s) * 18, ...st, mood: st.air ? "happy" : "hi", blink: idleBlink(t, r.i + 70), lx: -5, ly: 0 });
      });
    }

    /* 4 · made by people */
    if (t >= T.s3Out && t < T.mergeEnd) {
      made.words.forEach((w, i) => wordState(w, t, (i < 3 ? T.m1 : T.m2) + (i < 3 ? i : i - 3) * 0.12, T.s4Out + i * 0.03));
      detailSwash.set(E.inOutCubic(prog(t, T.m2 + 0.9, T.m2 + 1.25)) * (t < T.s4Out + 0.1 ? 1 : 0));
      still.words.forEach((w, i) => wordState(w, t, T.still + i * 0.08, T.s4Out + 0.05));
      const inn = E.outBack(prog(t, T.m1 + 0.3, T.m1 + 0.8), 1.6);
      const out = E.inCubic(prog(t, T.s4Out, T.s4Out + 0.35));
      const st = merge({ dy: Math.sin(t * 2.2) * 5, sx: 1, sy: 1, air: false }, hop(t, T.still + 0.4, 0.4, L.mimo4.size * 0.3));
      let mood = st.air ? "happy" : "hi";
      if (t >= T.still + 0.9 && t < T.still + 1.5) mood = "wink";
      const l = look(t, [[T.m1 + 0.3, V ? 0 : -6, -5], [T.still, V ? 0 : -6, -2]]);
      if (inn <= 0.001) mimo4.hide();
      else mimo4.set({ x: L.mimo4.x, y: lerp(L.mimo4.y + L.mimo4.size, L.mimo4.y, inn) + out * L.mimo4.size, size: L.mimo4.size, ...st, mood, lx: l[0], ly: l[1], blink: idleBlink(t, 80) });
    }

    /* 5 · lockup */
    if (t >= T.s4Out) {
      const lk = L.lock;
      const fall = E.inCubic(prog(t, T.s4Out + 0.3, T.mergeEnd));
      let x = W / 2, y = lerp(-lk.size * 0.3, lk.mimoY + 80, fall), size = lk.size * 1.2;
      let st = { dy: 0, sx: 1, sy: 1 };
      let mood = "surprised";
      const gap = lk.size * 0.05, total = lk.size * 0.7 + gap + M.wordW;
      if (t >= T.mergeEnd) {
        const w = wob(t, T.mergeEnd, 3, 5);
        st = { dy: 0, sx: 1 + 0.22 * w, sy: 1 - 0.26 * w };
        const p = E.inOutCubic(prog(t, T.word - 0.2, T.word + 0.35));
        x = lerp(W / 2, W / 2 - total / 2 + lk.size * 0.35, p);
        y = lerp(lk.mimoY + 80, lk.wordY + M.wordH * 0.32, p);
        size = lerp(lk.size * 1.2, lk.size, p);
        st = merge(st, hop(t, T.finalHop, 0.4, lk.size * 0.3));
        mood = t < T.mergeEnd + 0.35 || st.air || (t >= T.finalHop && t < T.finalHop + 0.6) ? "happy" : "hi";
        if (t >= T.wink && t < T.wink + 0.55) mood = "wink";
      }
      const l = look(t, [[T.word + 0.1, 5, 1], [T.tagline, 2, 5], [T.chip + 0.2, 0, 5], [T.finalHop + 0.6, 0, 0]]);
      if (t >= T.s4Out + 0.3) mimo5.set({ x, y, size, ...st, mood, lx: l[0], ly: l[1], blink: blinkAt(t, T.mergeEnd + 1.6) + blinkAt(t, T.end - 0.5) });
      else mimo5.hide();
      wordmark.box.style.left = W / 2 - total / 2 + lk.size * 0.7 + gap + "px";
      wordmark.box.style.top = lk.wordY - M.wordH * 0.5 + "px";
      wordmark.words.forEach((w, i) => wordState(w, t, T.word + i * 0.08, null, 0.5));
      tagline.words.forEach((w, i) => wordState(w, t, T.tagline + i * 0.08, null));
      const cs = popIn(t, T.chip, 0.45, 2);
      show(chip, cs > 0.01);
      chip.style.transform = `translate(${W / 2 - M.chipW / 2}px,${lk.chipY}px) scale(${cs})`;
      fam.forEach((r) => {
        const s = popIn(t, T.fam + r.i * 0.03, 0.4, 2.4);
        if (s <= 0.001) return r.c.hide();
        const st2 = hop(t, T.finalHop + Math.abs(r.i - 6) * 0.04, 0.34, lk.rowSize * 0.3);
        r.c.set({ x: W / 2 + (r.i - 6) * lk.rowDx, y: lk.rowY, size: lk.rowSize, scale: s, ...st2, mood: st2.air ? "happy" : "hi", blink: idleBlink(t, r.i + 20), lx: (6 - r.i) * 0.5, ly: -3 });
      });
    }
  }

  K.start(render, measure);
})();
