/* "Almost here." A 20 s hype spot for MIMO's launch. No URL: it ends on the wordmark and "Coming soon".
 *
 *  0.0–4.0  On ink: a countdown, 3 · 2 · 1, with Mimo peeking up at it. "Ready?" An iris opens to lime.
 *  4.0–8.0  "MIMO is almost here." The whole family pops in and bounces on the beat.
 *  8.0–12.0 On white: "Smart. Friendly. Free to start." One family member per line.
 * 12.0–16.0 On ink: "Be there on day one." Mimo hops onto the Get started button.
 * 16.0–20.0 Lockup: Mimo, the wordmark, the line, a "Coming soon" chip and the family.
 *
 * Music markers (dive, irisEnd, chatOut, freeOut, mergeEnd, finalHop) tell audio.py where its sections change. */
(function () {
  const K = window.KIT;
  const { W, H, V, E, C, el, show, prog, lerp, clamp, wob, hop, merge, blinkAt, idleBlink, look, popIn, wordState, Words, Swash, Creature } = K;

  /* ---------------- timeline (120 BPM) ---------------- */
  const T = {
    end: 20.0,
    n3: 0.5, n2: 1.0, n1: 1.5, ready: 2.5, readyHop: 3.0, iris: 3.75,
    l1: 4.5, row: 6.0, s2Out: 7.6,
    w1: 8.0, w2: 8.75, w3: 9.5, swash3: 9.95, sub: 10.5, s3Out: 11.6,
    be: 12.25, btn: 13.25, jump: 14.0, press: 14.5, s4Out: 15.6,
    word: 16.75, tagline: 17.25, chip: 17.75, fam: 18.0, finalHop: 18.5, wink: 19.25,
  };
  Object.assign(T, { dive: 8.0, irisEnd: 8.0, chatOut: 12.0, freeOut: 16.0, mergeEnd: 16.5 });
  const IRIS1 = T.iris + 0.5;

  const CUES = [];
  const cue = (t, sfx, o = {}) => CUES.push({ t: +t.toFixed(4), sfx, ...o });
  [T.n3, T.n2, T.n1].forEach((t, i) => { cue(t, "tick", { pan: 0 }); cue(t, "word", { note: [0, 4, 7][i], gain: 0.8 }); });
  cue(T.ready, "word", { note: 12 });
  cue(T.readyHop, "boing", { note: 7 });
  cue(T.iris, "whoosh", { dur: 0.5, dir: "out" });
  cue(IRIS1, "impact");
  [0, 1, 2, 3].forEach((i) => cue(T.l1 + i * 0.25, "word", { note: [0, 4, 7, 12][i], gain: 0.7 }));
  for (let i = 0; i < 14; i++) cue(T.row + i * 0.06, "blip", { gain: 0.3, pan: i / 6.5 - 1, note: i });
  [6.5, 7.0].forEach((t) => cue(t, "boing", { note: 5, gain: 0.5 }));
  cue(T.s2Out, "whoosh", { dur: 0.4, dir: "up" });
  [T.w1, T.w2, T.w3].forEach((t, i) => { cue(t, "word", { note: [0, 4, 7][i] }); cue(t + 0.2, "pop", { note: [7, 9, 12][i], pan: [-0.4, 0, 0.4][i] }); });
  cue(T.swash3, "swish", { dur: 0.35 });
  cue(T.sub, "word", { note: 12, gain: 0.5 });
  cue(T.s3Out, "whoosh", { dur: 0.4, dir: "down" });
  [0, 1, 2, 3, 4].forEach((i) => cue(T.be + i * 0.12, "word", { note: [0, 2, 4, 7, 12][i], gain: 0.6 }));
  cue(T.btn, "pop", { note: 7 });
  cue(T.jump, "swish", { dur: 0.3 });
  cue(T.press, "thump", { gain: 0.8 });
  cue(T.press + 0.05, "check", { note: 12 });
  cue(T.s4Out, "riser", { dur: T.mergeEnd - T.s4Out });
  cue(T.mergeEnd, "impact");
  for (let i = 0; i < 4; i++) cue(T.word + i * 0.08, "key", { seed: 70 + i, gain: 1.4 });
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
        num: { y: 420, fs: 620 }, ready: { y: 560, fs: 170 }, mimo1: { x: 540, y: 1960, size: 640 },
        title: { x: 0, y: 420, fs: 150, maxW: 960, align: "center" }, row: { y: 1180, size: 150, dx: 138, perRow: 7, dy: 260 },
        words: { x: 84, y: 420, fs: 170, maxW: 920 }, trio: { xs: [230, 540, 850], y: 1330, size: 250 }, sub: { y: 1460, fs: 50 },
        be: { x: 0, y: 420, fs: 150, maxW: 960, align: "center" },
        btn: { cx: 540, y: 1120, fs: 60 }, mimoFrom: [250, 1720], mimoSize: 300,
        lock: { mimoY: 760, size: 330, wordY: 800, fs: 170, tagY: 1080, tagFs: 54, chipY: 1220, chipFs: 40, rowY: 1640, rowSize: 88, rowDx: 78 },
      }
    : {
        num: { y: 150, fs: 600 }, ready: { y: 330, fs: 180 }, mimo1: { x: 1500, y: 1180, size: 560 },
        title: { x: 0, y: 190, fs: 170, maxW: 1700, align: "center" }, row: { y: 900, size: 120, dx: 118, perRow: 14, dy: 0 },
        words: { x: 140, y: 160, fs: 190, maxW: 1100 }, trio: { xs: [1330, 1560, 1790], y: 760, size: 230 }, sub: { y: 900, fs: 50 },
        be: { x: 140, y: 250, fs: 160, maxW: 1000, align: "left" },
        btn: { cx: 1450, y: 600, fs: 60 }, mimoFrom: [1150, 1180], mimoSize: 280,
        lock: { mimoY: 380, size: 300, wordY: 400, fs: 180, tagY: 640, tagFs: 50, chipY: 760, chipFs: 36, rowY: 1010, rowSize: 92, rowDx: 110 },
      };

  /* ---------------- build ---------------- */
  const stage = K.stage;
  const layer = (bg) => el("div", "abs", stage, { width: W + "px", height: H + "px", background: bg });
  const bgInk = layer(C.INK), bgLime = layer(C.LIME), bgWhite = layer("#fff"), bgInk2 = layer(C.INK), bgWhite2 = layer("#fff");
  const s1 = el("div", "abs", stage), s2 = el("div", "abs", stage), s3 = el("div", "abs", stage), s4 = el("div", "abs", stage), s5 = el("div", "abs", stage);

  // 1 · countdown
  const nums = ["3", "2", "1"].map((n) => Words(s1, [[n]], { x: 0, y: L.num.y, fs: L.num.fs, align: "center", width: W, style: { color: C.LIME } }));
  const ready = Words(s1, [["Ready?"]], { x: 0, y: L.ready.y, fs: L.ready.fs, align: "center", width: W, style: { color: "#fff" } });
  const mimo1 = new Creature("mimo", s1);

  // 2 · almost here, with everyone
  const title = Words(s2, [["MIMO", "is"], ["almost", "here."]], { x: L.title.x, y: L.title.y, fs: L.title.fs, align: L.title.align, width: W });
  const hereSwash = Swash(title.words[3].line, title.words[3], "#fff");
  // (no wedge here: it's lime, and this scene is on lime)
  const FAM = ["nib", "drip", "bean", "mimo", "flick", "pebble", "moon", "puddle", "boot", "peanut", "scoop", "tofu", "lemon"];
  const fam = FAM.map((id, i) => ({ c: new Creature(id, s2), i }));

  // 3 · what it is
  const words3 = Words(s3, [["Smart."], ["Friendly."], ["Free", "to", "start."]], { x: L.words.x, y: L.words.y, fs: L.words.fs });
  const freeSwash = Swash(words3.words[2].line, words3.words[2]);
  const trio = ["scoop", "puddle", "lemon"].map((id) => new Creature(id, s3));
  const sub = Words(s3, [["An", "assistant", "anyone", "can", "use."]], { x: 0, y: L.sub.y, fs: L.sub.fs, align: V ? "center" : "left", width: V ? W : undefined, cls: "body", style: { fontWeight: 700, color: C.INK2, whiteSpace: "nowrap" } });
  if (!V) sub.box.style.left = L.words.x + "px";

  // 4 · day one
  const be = Words(s4, [["Be", "there"], ["on", "day", "one."]], { x: L.be.x, y: L.be.y, fs: L.be.fs, align: L.be.align, width: L.be.align === "center" ? W : undefined, style: { color: "#fff" } });
  const oneSwash = Swash(be.words[4].line, be.words[4]);
  const btn = el("div", "abs", s4, { fontFamily: "Unbounded", fontWeight: 700, fontSize: L.btn.fs + "px", color: C.INK, background: C.LIME, borderRadius: "999px", padding: "0.55em 1.2em", whiteSpace: "nowrap", letterSpacing: "-0.01em", transformOrigin: "50% 100%" });
  const btnA = el("span", "", btn), btnB = el("span", "", btn, { position: "absolute", left: 0, right: 0, textAlign: "center" });
  btnA.textContent = "Get started";
  btnB.textContent = "See you there!";
  const mimo4 = new Creature("mimo", s4);

  // 5 · lockup
  const mimo5 = new Creature("mimo", s5);
  const wordmark = Words(s5, [["m", "i", "m", "o"]], { x: 0, y: 0, fs: L.lock.fs, style: { letterSpacing: "-0.05em" } });
  wordmark.box.querySelectorAll(".line")[0].childNodes.forEach((n) => n.nodeType === 3 && (n.textContent = ""));
  const tagline = Words(s5, [["Your", "new", "favourite", "AI", "is", "almost", "here."]], { x: 0, y: L.lock.tagY, fs: L.lock.tagFs, align: "center", width: W, cls: "body", style: { fontWeight: 700 } });
  const chip = el("div", "abs", s5, { fontFamily: "Unbounded", fontWeight: 700, fontSize: L.lock.chipFs + "px", color: C.INK, background: C.LIME, borderRadius: "999px", padding: "0.5em 1.1em", whiteSpace: "nowrap", letterSpacing: "-0.01em" });
  chip.textContent = "Coming soon";
  const ROW = ["nib", "wedge", "bean", "flick", "drip", "pebble", "moon", "puddle", "lemon", "boot", "peanut", "scoop", "tofu"];
  const row = ROW.map((id, i) => ({ c: new Creature(id, s5), i }));

  /* ---------------- measure ---------------- */
  const M = {};
  function measure() {
    title.fit(L.title.maxW);
    hereSwash.place();
    words3.fit(L.words.maxW);
    freeSwash.place();
    be.fit(L.be.maxW);
    oneSwash.place();
    sub.fit(V ? W - 120 : 1100);
    tagline.fit(W - 120);
    const b = btn.getBoundingClientRect();
    M.btnW = b.width; M.btnH = b.height;
    btnB.style.top = (b.height - btnA.getBoundingClientRect().height) / 2 + "px";
    M.chipW = chip.getBoundingClientRect().width;
    const wm = wordmark.box.getBoundingClientRect();
    M.wordW = wm.width; M.wordH = wm.height;
  }

  /* ---------------- render ---------------- */
  const wipe = (layerEl, t0, t1) => {
    const p = E.inOutCubic(prog(T.__t, t0, t1));
    show(layerEl, T.__t >= t0);
    layerEl.style.clipPath = `inset(${(100 - 100 * p).toFixed(2)}% 0 0 0)`;
  };

  function render(t) {
    T.__t = t;
    const ir = E.inOutCubic(prog(t, T.iris, IRIS1));
    const ic = [L.mimo1.x, L.mimo1.y - L.mimo1.size * 0.5];
    show(bgLime, t >= T.iris);
    bgLime.style.clipPath = `circle(${(ir * Math.hypot(W, H) * 1.1).toFixed(1)}px at ${ic[0]}px ${ic[1]}px)`;
    wipe(bgWhite, T.s2Out, T.s2Out + 0.4);
    wipe(bgInk2, T.s3Out, T.s3Out + 0.4);
    wipe(bgWhite2, T.s4Out, T.s4Out + 0.4);
    show(s1, t < IRIS1);
    show(s2, t >= T.iris && t < T.w1 + 0.2);
    show(s3, t >= T.s2Out && t < T.be + 0.3);
    show(s4, t >= T.s3Out && t < T.mergeEnd);
    show(s5, t >= T.s4Out);

    /* 1 · countdown */
    if (t < IRIS1) {
      const times = [T.n3, T.n2, T.n1];
      nums.forEach((n, i) => wordState(n.words[0], t, times[i] + (i ? 0.02 : 0), i < 2 ? times[i + 1] - 0.34 : T.ready - 0.3, 0.24));
      wordState(ready.words[0], t, T.ready, T.iris, 0.4);
      const up = E.outBack(prog(t, 0.15, 0.6), 1.6);
      let st = merge(hop(t, T.readyHop, 0.42, L.mimo1.size * 0.35), { dy: 0, sx: 1, sy: 1, air: false });
      const nudge = times.reduce((a, k) => a - 0.12 * wob(t, k, 4, 9), 0);
      st.sy *= 1 + nudge; st.sx *= 1 - nudge * 0.6;
      let mood = t < T.n3 ? "hi" : t < T.ready ? "surprised" : "happy";
      if (!st.air && t > T.readyHop + 0.5) mood = "hi";
      const l = look(t, [[0.4, V ? 0 : -6, -6], [T.ready + 0.1, V ? 0 : -6, -3]]);
      mimo1.set({ x: L.mimo1.x, y: lerp(L.mimo1.y + L.mimo1.size * 0.8, L.mimo1.y, up), size: L.mimo1.size, ...st, mood, lx: l[0], ly: l[1], blink: blinkAt(t, 2.1) });
    }

    /* 2 · almost here */
    if (t >= T.iris && t < T.w1 + 0.2) {
      title.words.forEach((w, i) => wordState(w, t, T.l1 + i * 0.25, T.s2Out + i * 0.03));
      hereSwash.set(E.inOutCubic(prog(t, T.l1 + 0.95, T.l1 + 1.3)) * (t < T.s2Out + 0.1 ? 1 : 0));
      const n = fam.length;
      fam.forEach((f) => {
        const t0 = T.row + f.i * 0.06;
        const s = popIn(t, t0, 0.4, 2.4) * (1 - E.inBack(prog(t, T.s2Out + f.i * 0.02, T.s2Out + 0.3 + f.i * 0.02)));
        if (s <= 0.001) return f.c.hide();
        const st = merge(hop(t, 6.5 + (f.i % 2) * 0.03, 0.34, L.row.size * 0.35), hop(t, 7.0 + ((f.i + 1) % 2) * 0.03, 0.34, L.row.size * 0.35));
        const big = f.c.id === "mimo" ? 1.35 : 1;
        const per = L.row.perRow, col = f.i % per, rowN = Math.floor(f.i / per), inRow = Math.min(per, n - rowN * per);
        f.c.set({ x: W / 2 + (col - (inRow - 1) / 2) * L.row.dx + (rowN % 2 ? L.row.dx * 0.25 : 0), y: L.row.y + rowN * L.row.dy, size: L.row.size * big, scale: s, ...st, mood: st.air ? "happy" : "hi", blink: idleBlink(t, f.i + 30), lx: 0, ly: -4 });
      });
    }

    /* 3 · smart, friendly, free to start */
    if (t >= T.s2Out && t < T.be + 0.3) {
      const ins = [T.w1, T.w2, T.w3, T.w3 + 0.1, T.w3 + 0.2];
      words3.words.forEach((w, i) => wordState(w, t, ins[i], T.s3Out + i * 0.03));
      freeSwash.set(E.inOutCubic(prog(t, T.swash3, T.swash3 + 0.35)) * (t < T.s3Out + 0.1 ? 1 : 0));
      trio.forEach((c, i) => {
        const t0 = [T.w1, T.w2, T.w3][i] + 0.2;
        const s = popIn(t, t0) * (1 - E.inBack(prog(t, T.s3Out + i * 0.04, T.s3Out + 0.3 + i * 0.04)));
        if (s <= 0.001) return c.hide();
        const st = merge({ dy: Math.sin(t * 2.3 + i) * 4, sx: 1, sy: 1, air: false }, hop(t, T.sub + 0.3 + i * 0.08, 0.36, L.trio.size * 0.25));
        const y = V ? L.trio.y : L.trio.y + (i === 1 ? -60 : 0);
        c.set({ x: L.trio.xs[i], y, size: L.trio.size, scale: s, rot: (1 - s) * (i % 2 ? 20 : -20), ...st, mood: t < t0 + 0.35 ? "surprised" : st.air ? "happy" : "hi", blink: idleBlink(t, i + 40), lx: V ? 0 : -5, ly: V ? -5 : -2 });
      });
      sub.words.forEach((w, i) => wordState(w, t, T.sub + i * 0.06, T.s3Out + 0.05));
    }

    /* 4 · day one */
    if (t >= T.s3Out && t < T.mergeEnd) {
      be.words.forEach((w, i) => wordState(w, t, T.be + i * 0.12, T.s4Out + i * 0.03));
      oneSwash.set(E.inOutCubic(prog(t, T.be + 0.7, T.be + 1.05)) * (t < T.s4Out + 0.1 ? 1 : 0));
      // the button pops up, squashes when Mimo lands on it, then says hello
      const bs = popIn(t, T.btn, 0.45, 2) * (1 - E.inBack(prog(t, T.s4Out, T.s4Out + 0.35)));
      show(btn, bs > 0.01);
      const sq = t >= T.press ? 0.18 * wob(t, T.press, 3, 6) : 0;
      const bx = L.btn.cx - M.btnW / 2, by = L.btn.y;
      btn.style.transform = `translate(${bx}px,${by}px) translate(${(M.btnW / 2) * (1 - bs)}px,${M.btnH * (1 - bs)}px) scale(${(bs * (1 + sq * 0.5)).toFixed(4)},${(bs * (1 - sq)).toFixed(4)})`;
      const sw = E.outCubic(prog(t, T.press + 0.05, T.press + 0.3));
      btnA.style.opacity = 1 - sw;
      btnB.style.opacity = sw;
      btn.style.background = t >= T.press + 0.05 ? "#fff" : C.LIME;

      // Mimo walks in, hops onto the button and stays there
      const arrive = E.outBack(prog(t, T.btn + 0.2, T.btn + 0.7), 1.5);
      const [fx, fy] = L.mimoFrom;
      const tx = L.btn.cx, ty = by + (t >= T.press ? M.btnH * sq : 0) + 6;
      let x = fx, y = lerp(fy + L.mimoSize, fy, arrive), mood = "hi";
      let st = { dy: 0, sx: 1, sy: 1, air: false };
      if (t >= T.jump - 0.12) {
        const u = prog(t, T.jump, T.press);
        x = lerp(fx, tx, E.inOutCubic(u));
        y = lerp(fy, ty, u) - (t < T.press ? 260 * 4 * u * (1 - u) : 0);
        st = hop(t, T.jump, 0, 0);
        if (t >= T.press) { const j = wob(t, T.press); st = { dy: 0, sx: 1 + 0.15 * j, sy: 1 - 0.2 * j, air: false }; }
        mood = t < T.press + 0.3 ? "surprised" : "happy";
      }
      if (t > T.press + 0.9) mood = "hi";
      const out = E.inCubic(prog(t, T.s4Out, T.s4Out + 0.35));
      const l = look(t, [[T.btn, V ? 4 : 5, 4], [T.press + 0.3, 0, -4]]);
      if (arrive <= 0) mimo4.hide();
      else mimo4.set({ x, y: y + out * 400, size: L.mimoSize, ...st, mood, lx: l[0], ly: l[1], blink: idleBlink(t, 50) });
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
      tagline.words.forEach((w, i) => wordState(w, t, T.tagline + i * 0.06, null));
      const cs = popIn(t, T.chip, 0.45, 2);
      show(chip, cs > 0.01);
      chip.style.transform = `translate(${W / 2 - M.chipW / 2}px,${lk.chipY}px) scale(${cs})`;
      chip.style.transformOrigin = "50% 50%";
      row.forEach((r) => {
        const s = popIn(t, T.fam + r.i * 0.03, 0.4, 2.4);
        if (s <= 0.001) return r.c.hide();
        const st2 = hop(t, T.finalHop + Math.abs(r.i - 6) * 0.04, 0.34, lk.rowSize * 0.3);
        r.c.set({ x: W / 2 + (r.i - 6) * lk.rowDx, y: lk.rowY, size: lk.rowSize, scale: s, ...st2, mood: st2.air ? "happy" : "hi", blink: idleBlink(t, r.i + 20), lx: (6 - r.i) * 0.5, ly: -3 });
      });
    }
  }

  K.start(render, measure);
})();
