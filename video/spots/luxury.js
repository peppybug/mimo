/* "Intelligence shouldn't be a luxury." — MIMO's pricing principle as a 20.5 s spot.
 *
 *  0.0–4.0  On ink: a price tag swings in, the principle rises word by word, Mimo hops and knocks the tag off.
 *  4.0–8.0  An iris opens to white. A price rolls down €29.99 → €19.99 → €9.99 → €0. "MIMO Free. Not a trial."
 *  8.0–12.0 Seven family members pop in, each carrying a feature that's included. "All of it. Free."
 * 12.0–16.0 "Need more room?" Plus and Pro slide in. "Paid plans add capacity. Not the best parts."
 * 16.0–20.5 Lockup: Mimo, the wordmark, the principle, the pricing URL and the whole family.
 *
 * Music markers (dive, irisEnd, chatOut, freeOut, mergeEnd, finalHop) tell audio.py where its sections change. */
(function () {
  const K = window.KIT;
  const { W, H, V, E, C, el, show, prog, lerp, clamp, wob, hop, merge, blinkAt, idleBlink, look, popIn, popOut, wordState, Words, Swash, Creature } = K;

  /* ---------------- timeline (120 BPM) ---------------- */
  const T = {
    end: 20.5,
    tagIn: 0.3, mimoUp: 1.4, t1: 2.0, t2: 2.5, t3: 3.0, knock: 3.5, tagFall: 3.75,
    iris: 4.0, irisEnd: 4.5, p0: 4.5, p1: 5.0, p2: 5.5, p3: 6.0, swash: 6.1, freeChip: 6.5, trial: 7.0, s2Out: 7.6,
    cap1: 8.0, feat: 8.5, featStep: 0.4, cap2: 11.0, s3Out: 11.6,
    more: 12.0, plus: 12.75, pro: 13.25, cap3: 14.25, cap4: 14.75, s4Out: 15.6,
    land: 16.0, word: 16.75, tagline: 17.25, url: 17.75, fam: 18.0, finalHop: 18.5, wink: 19.25,
  };
  // music markers for audio.py: groove 2–8, light 8–12, full 12–16, outro from 16.5
  Object.assign(T, { dive: 8.0, chatOut: 12.0, freeOut: 16.0, mergeEnd: 16.5 });
  T.irisEnd = 8.0; // audio.py: the light section's rhythm starts right away (our visual iris uses T.iris…T.p0)
  const IRIS0 = 4.0, IRIS1 = 4.5;

  const CUES = [];
  const cue = (t, sfx, o = {}) => CUES.push({ t: +t.toFixed(4), sfx, ...o });
  cue(T.tagIn, "whoosh", { dur: 0.5, dir: "down" });
  cue(T.tagIn + 0.45, "tick", { pan: 0.4 });
  cue(T.mimoUp, "pop", { note: 0, gain: 0.7 });
  [T.t1, T.t2, T.t3].forEach((t, i) => cue(t, "word", { note: [0, 4, 7][i] }));
  cue(T.knock, "boing", { note: 5 });
  cue(T.knock + 0.25, "thump", { gain: 0.6 });
  cue(T.tagFall, "whoosh", { dur: 0.5, dir: "down" });
  cue(IRIS0, "whoosh", { dur: 0.5, dir: "out" });
  cue(IRIS1, "pop", { note: 0, gain: 0.6 });
  [T.p0, T.p1, T.p2].forEach((t, i) => cue(t, "tick", { pan: 0.2 * (i - 1) }));
  cue(T.p3, "ding", { note: 12 });
  cue(T.swash, "swish", { dur: 0.35 });
  cue(T.p3 + 0.4, "boing", { note: 7 });
  cue(T.freeChip, "pop", { note: 9, gain: 0.7 });
  cue(T.trial, "word", { note: 4, gain: 0.6 });
  cue(T.s2Out, "whoosh", { dur: 0.4, dir: "up" });
  cue(T.cap1, "word", { note: 0, gain: 0.7 });
  const scale = [0, 2, 4, 7, 9, 12, 14];
  for (let i = 0; i < 7; i++) cue(T.feat + i * T.featStep, "pop", { note: scale[i], pan: i / 3 - 1, gain: 0.75 });
  cue(T.cap2, "word", { note: 12 });
  cue(T.cap2 + 0.1, "swish", { dur: 0.35 });
  cue(T.s3Out, "whoosh", { dur: 0.4, dir: "down" });
  cue(T.more, "word", { note: 4 });
  cue(T.plus, "whoosh", { dur: 0.3, dir: "up", gain: 0.5 });
  cue(T.plus + 0.3, "pop", { note: 7, pan: -0.4 });
  cue(T.pro, "whoosh", { dur: 0.3, dir: "up", gain: 0.5 });
  cue(T.pro + 0.3, "pop", { note: 12, pan: 0.4 });
  cue(T.cap3, "word", { note: 7, gain: 0.6 });
  cue(T.cap4, "word", { note: 12, gain: 0.7 });
  cue(T.cap4 + 0.35, "scribble", { dur: 0.3 });
  cue(T.s4Out, "riser", { dur: T.land + 0.5 - T.s4Out });
  cue(T.mergeEnd, "impact");
  for (let i = 0; i < 4; i++) cue(T.word + i * 0.08, "key", { seed: 90 + i, gain: 1.4 });
  cue(T.tagline, "word", { note: 4, gain: 0.5 });
  cue(T.url, "pop", { note: 12, gain: 0.6 });
  for (let i = 0; i < 14; i++) cue(T.fam + i * 0.03, "blip", { gain: 0.22, pan: i / 6.5 - 1, note: i });
  cue(T.finalHop + 0.4, "chime");
  cue(T.wink, "blip", { gain: 0.6 });
  window.TIMELINE = { T };
  window.CUES = CUES;
  window.VO = [];

  /* ---------------- layout ---------------- */
  const L = V
    ? {
        tag: { x: 760, top: -40, len: 330, w: 330 },
        title: { x: 84, y: 520, fs: 150, maxW: 912 },
        mimo1: { x: 560, y: 1940, size: 620 },
        price: { y: 690, maxW: 940 }, chip: { y: 560 }, trial: { y: 1080, fs: 56 },
        mimo2: { x: 540, y: 1760, size: 440 },
        cap1: { y: 170, fs: 96, maxW: 940 },
        feats: [[230, 700], [540, 640], [850, 700], [230, 1120], [540, 1060], [850, 1120], [540, 1480]], featSize: 210, chipFs: 36,
        cap2: { y: 1650, fs: 120 },
        more: { y: 170, fs: 104, maxW: 940 },
        cards: [{ x: 60, y: 640 }, { x: 560, y: 640 }], card: { w: 460, h: 560 },
        cap3: { y: 1380, fs: 64, maxW: 960 },
        lock: { mimoY: 760, size: 330, wordY: 800, fs: 170, tagY: 1080, tagFs: 54, urlY: 1220, urlFs: 38, rowY: 1640, rowSize: 88, rowDx: 78 },
      }
    : {
        tag: { x: 1520, top: -40, len: 300, w: 330 },
        title: { x: 140, y: 250, fs: 150, maxW: 1100 },
        mimo1: { x: 1500, y: 1160, size: 520 },
        price: { y: 300, maxW: 1100 }, chip: { y: 200 }, trial: { y: 680, fs: 54 },
        mimo2: { x: 1660, y: 1000, size: 380 },
        cap1: { y: 90, fs: 96, maxW: 1600 },
        feats: [[260, 600], [490, 560], [720, 600], [960, 560], [1200, 600], [1430, 560], [1660, 600]], featSize: 190, chipFs: 32,
        cap2: { y: 820, fs: 120 },
        more: { y: 90, fs: 96, maxW: 1600 },
        cards: [{ x: 420, y: 410 }, { x: 1000, y: 410 }], card: { w: 500, h: 400 },
        cap3: { y: 850, fs: 56, maxW: 1600 },
        lock: { mimoY: 380, size: 300, wordY: 400, fs: 180, tagY: 640, tagFs: 50, urlY: 760, urlFs: 34, rowY: 1010, rowSize: 92, rowDx: 110 },
      };

  /* ---------------- build ---------------- */
  const stage = K.stage;
  const ink = el("div", "abs", stage, { width: W + "px", height: H + "px", background: C.INK });
  const white = el("div", "abs", stage, { width: W + "px", height: H + "px", background: "#fff" });
  const s1 = el("div", "abs", stage);
  const s2 = el("div", "abs", stage);
  const s3 = el("div", "abs", stage);
  const s4 = el("div", "abs", stage);
  const s5 = el("div", "abs", stage);

  // 1 · the price tag on a string
  const tag = el("div", "abs", s1, { width: L.tag.w + "px", height: L.tag.len + L.tag.w * 0.62 + "px", transformOrigin: "50% 0" });
  const th = L.tag.w * 0.62;
  tag.innerHTML = `<svg width="${L.tag.w}" height="${L.tag.len + th}" style="display:block;overflow:visible">
    <line x1="${L.tag.w / 2}" y1="0" x2="${L.tag.w / 2}" y2="${L.tag.len + 24}" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
    <g transform="translate(0 ${L.tag.len})">
      <path d="M${L.tag.w / 2} 0 L${L.tag.w - 20} 60 Q${L.tag.w} 66 ${L.tag.w} 88 L${L.tag.w} ${th - 24} Q${L.tag.w} ${th} ${L.tag.w - 24} ${th} L24 ${th} Q0 ${th} 0 ${th - 24} L0 88 Q0 66 20 60 Z" fill="${C.LIME}"/>
      <circle cx="${L.tag.w / 2}" cy="38" r="13" fill="${C.INK}"/>
      <text x="${L.tag.w / 2}" y="${th - 48}" text-anchor="middle" font-family="Unbounded" font-weight="800" font-size="${L.tag.w * 0.3}" fill="${C.INK}" letter-spacing="-4">€€€</text>
    </g></svg>`;
  const title = Words(s1, [["Intelligence"], ["shouldn't", "be"], ["a", "luxury."]], { x: L.title.x, y: L.title.y, fs: L.title.fs, style: { color: "#fff" } });
  const mimo1 = new Creature("mimo", s1);

  // 2 · the price rolls down to €0
  const PRICES = ["€29.99", "€19.99", "€9.99", "€0"];
  const prices = PRICES.map((p) => Words(s2, [[p]], { x: 0, y: L.price.y, fs: 300, align: "center", width: W }));
  const zeroSwash = Swash(prices[3].words[0].line, prices[3].words[0]);
  const freeChip = el("div", "abs body", s2, { fontWeight: 800, fontSize: (V ? 46 : 42) + "px", background: C.PS, color: "#fff", padding: "0.4em 0.9em", borderRadius: "999px", whiteSpace: "nowrap", fontFamily: "Unbounded", letterSpacing: "-0.01em" });
  freeChip.textContent = "MIMO Free";
  const trial = Words(s2, [["Not", "a", "trial.", "No", "card", "needed."]], { x: 0, y: L.trial.y, fs: L.trial.fs, align: "center", width: W, cls: "body", style: { fontWeight: 700, color: C.INK2 } });
  const mimo2 = new Creature("mimo", s2);

  // 3 · the features, each carried by a family member
  const FEATS = [["nib", "Memory"], ["scoop", "Research"], ["tofu", "Coding"], ["puddle", "Voice"], ["drip", "Images & files"], ["bean", "Personalities"], ["lemon", "MIMO Labs"]];
  const cap1 = Words(s3, [["Everything", "you", "need"]], { x: 0, y: L.cap1.y, fs: L.cap1.fs, align: "center", width: W });
  const feats = FEATS.map(([id, label], i) => {
    const chip = el("div", "abs body", s3, { fontWeight: 700, fontSize: L.chipFs + "px", background: C.LAV2, padding: "0.32em 0.8em", borderRadius: "999px", whiteSpace: "nowrap", transformOrigin: "50% 0" });
    chip.textContent = label;
    return { c: new Creature(id, s3), chip, x: L.feats[i][0], y: L.feats[i][1], i };
  });
  const cap2 = Words(s3, [["All", "free."]], { x: 0, y: L.cap2.y, fs: L.cap2.fs, align: "center", width: W });
  const cap2Swash = Swash(cap2.words[1].line, cap2.words[1]);

  // 4 · more room, if you need it
  const more = Words(s4, [["Need", "more", "room?"]], { x: 0, y: L.more.y, fs: L.more.fs, align: "center", width: W });
  const PLANS = [
    { name: "MIMO Plus", price: "€7.99", who: "boot", bg: C.LAV, fg: C.INK, sub: C.INK2 },
    { name: "MIMO Pro", price: "€17.99", who: "pebble", bg: C.INK, fg: "#fff", sub: "rgba(255,255,255,0.75)" },
  ];
  const cards = PLANS.map((p, i) => {
    const pos = L.cards[i], c = L.card;
    const box = el("div", "abs", s4, { width: c.w + "px", height: c.h + "px", background: p.bg, borderRadius: "48px", transformOrigin: "50% 100%" });
    box.innerHTML = `<div style="position:absolute;left:44px;top:${c.h * 0.2}px;font-family:Unbounded;font-weight:700;font-size:${V ? 44 : 40}px;color:${p.fg};letter-spacing:-0.02em">${p.name}</div>
      <div style="position:absolute;left:44px;top:${c.h * 0.2 + (V ? 80 : 70)}px;font-family:Unbounded;font-weight:800;font-size:${V ? 104 : 96}px;color:${p.fg};letter-spacing:-0.05em;line-height:1">${p.price}</div>
      <div style="position:absolute;left:46px;top:${c.h * 0.2 + (V ? 200 : 180)}px;font-family:Figtree;font-weight:600;font-size:${V ? 38 : 34}px;color:${p.sub}">per month</div>
      <div style="position:absolute;left:44px;right:44px;bottom:44px;font-family:Figtree;font-weight:700;font-size:${V ? 36 : 32}px;color:${p.fg}">${i ? "Maximum capacity" : "More freedom"}</div>`;
    return { box, pos, c: new Creature(p.who, s4) };
  });
  const cap3 = Words(s4, [["Paid", "plans", "add", "capacity."], ["Not", "the", "best", "parts."]], { x: 0, y: L.cap3.y, fs: L.cap3.fs, align: "center", width: W, cls: "body", style: { fontWeight: 800, lineHeight: 1.25 } });
  const scrib = el("div", "", cap3.words[4].line, { position: "absolute", zIndex: 2, pointerEvents: "none" });
  scrib.innerHTML = `<svg viewBox="0 0 300 40" preserveAspectRatio="none" style="width:100%;height:100%;display:block;overflow:visible"><path d="M4 26C60 14 120 30 180 18S270 12 296 22" fill="none" stroke="${C.LIME}" stroke-width="12" stroke-linecap="round" pathLength="1" stroke-dasharray="1 1"/></svg>`;
  const scribPath = scrib.querySelector("path");

  // 5 · lockup
  const mimo5 = new Creature("mimo", s5);
  const wordmark = Words(s5, [["m", "i", "m", "o"]], { x: 0, y: 0, fs: L.lock.fs, style: { letterSpacing: "-0.05em" } });
  wordmark.box.querySelectorAll(".line")[0].childNodes.forEach((n) => n.nodeType === 3 && (n.textContent = ""));
  const tagline = Words(s5, [["Intelligence", "shouldn't", "be", "a", "luxury."]], { x: 0, y: L.lock.tagY, fs: L.lock.tagFs, align: "center", width: W, cls: "body", style: { fontWeight: 700 } });
  const url = el("div", "abs", s5, { fontFamily: "Unbounded", fontWeight: 600, fontSize: L.lock.urlFs + "px", color: C.INK, background: C.LIME, borderRadius: "999px", padding: "0.5em 1.1em", whiteSpace: "nowrap", letterSpacing: "-0.01em", transformOrigin: "50% 50%" });
  url.textContent = "peppybug.github.io/mimo/pricing";
  const ROW = ["nib", "wedge", "bean", "flick", "drip", "pebble", "moon", "puddle", "lemon", "boot", "peanut", "scoop", "tofu"];
  const row = ROW.map((id, i) => ({ c: new Creature(id, s5), i }));

  /* ---------------- measure ---------------- */
  let M = {};
  function measure() {
    title.fit(L.title.maxW);
    const fs = Math.min(...prices.map((p) => p.fit(L.price.maxW)));
    prices.forEach((p) => (p.box.style.fontSize = fs + "px"));
    zeroSwash.place();
    cap1.fit(L.cap1.maxW);
    cap2Swash.place();
    more.fit(L.more.maxW);
    cap3.fit(L.cap3.maxW);
    const w4 = cap3.words[4].mask, w7 = cap3.words[7].mask;
    Object.assign(scrib.style, { left: w4.offsetLeft + "px", width: w7.offsetLeft + w7.offsetWidth - w4.offsetLeft + "px", top: w4.offsetTop + w4.offsetHeight * 0.45 + "px", height: w4.offsetHeight * 0.4 + "px" });
    tagline.fit(W - 120);
    const fr = freeChip.getBoundingClientRect();
    M.chipW = fr.width;
    const ur = url.getBoundingClientRect();
    M.urlW = ur.width;
    const wm = wordmark.box.getBoundingClientRect();
    M.wordW = wm.width;
    M.wordH = wm.height;
    feats.forEach((f) => (f.w = f.chip.getBoundingClientRect().width));
  }

  /* ---------------- render ---------------- */
  function render(t) {
    // backgrounds: ink until the iris opens to white
    const ir = E.inOutCubic(prog(t, IRIS0, IRIS1));
    const ic = [L.mimo1.x, L.mimo1.y - L.mimo1.size * 0.5];
    white.style.clipPath = `circle(${(ir * Math.hypot(W, H) * 1.05).toFixed(1)}px at ${ic[0]}px ${ic[1]}px)`;
    show(white, t >= IRIS0);
    show(s1, t < IRIS1);
    show(s2, t >= IRIS0 && t < T.cap1 + 0.2);
    show(s3, t >= T.s2Out && t < T.more + 0.3);
    show(s4, t >= T.s3Out && t < T.land + 0.2);
    show(s5, t >= T.s4Out);

    /* 1 */
    if (t < IRIS1) {
      const drop = E.outCubic(prog(t, T.tagIn, T.tagIn + 0.5));
      const swing = (t < T.knock + 0.1 ? 1 : 0) * 14 * wob(t, T.tagIn + 0.35, 0.9, 1.1) + 3 * Math.sin(t * 2.4);
      let ty = lerp(-(L.tag.len + th + 40), L.tag.top, drop), rot = swing, tx = L.tag.x - L.tag.w / 2;
      // knocked loose: string snaps, the tag tumbles away
      const f = prog(t, T.tagFall, T.tagFall + 0.7);
      if (f > 0) { ty += 900 * f * f + -120 * f; rot += 160 * E.inCubic(f); tx += 180 * f; }
      tag.style.transform = `translate(${tx}px,${ty}px) rotate(${rot}deg)`;

      [0, 1, 2, 3, 4].forEach((i) => wordState(title.words[i], t, [T.t1, T.t2, T.t2 + 0.1, T.t3, T.t3 + 0.12][i], IRIS0 - 0.1 + i * 0.03));

      const up = E.outBack(prog(t, T.mimoUp, T.mimoUp + 0.5), 1.6);
      let st = hop(t, T.knock, 0.42, L.mimo1.size * 0.45);
      const y = lerp(L.mimo1.y + L.mimo1.size * 0.9, L.mimo1.y, up);
      let mood = t < T.mimoUp + 0.3 ? "surprised" : "hi";
      if (t > T.t3 + 0.2 && t < T.knock) mood = "thinking";
      if (st.air || (t > T.knock && t < IRIS0)) mood = t > T.tagFall ? "happy" : "surprised";
      const l = look(t, [[T.mimoUp + 0.3, 2, -6], [T.t1, -6, -3], [T.t3 + 0.2, 3, -6], [T.tagFall, 4, 4]]);
      mimo1.set({ x: L.mimo1.x, y, size: L.mimo1.size, ...st, mood, lx: l[0], ly: l[1], blink: blinkAt(t, 2.3) });
    }

    /* 2 */
    if (t >= IRIS0 && t < T.cap1 + 0.2) {
      const times = [T.p0, T.p1, T.p2, T.p3];
      prices.forEach((p, i) => wordState(p.words[0], t, times[i], i < 3 ? times[i + 1] - 0.3 : T.s2Out, 0.3));
      zeroSwash.set(E.inOutCubic(prog(t, T.swash, T.swash + 0.34)) * (t < T.s2Out + 0.1 ? 1 : 0));
      const cs = popIn(t, T.freeChip) * popOut(t, T.s2Out);
      show(freeChip, cs > 0.01);
      freeChip.style.transform = `translate(${W / 2 - (M.chipW * cs) / 2}px,${L.chip.y}px) scale(${cs})`;
      trial.words.forEach((w, i) => wordState(w, t, T.trial + i * 0.05, T.s2Out + 0.03));

      const inn = E.outBack(prog(t, IRIS1, IRIS1 + 0.4), 1.8);
      const out = E.inCubic(prog(t, T.s2Out, T.s2Out + 0.4));
      let st = merge(hop(t, T.p3, 0.42, L.mimo2.size * 0.35), hop(t, T.freeChip + 0.5, 0.36, L.mimo2.size * 0.2));
      const nudge = [T.p1, T.p2].reduce((a, k) => a - 0.12 * wob(t, k, 4, 9), 0);
      st.sy *= 1 + nudge; st.sx *= 1 - nudge * 0.6;
      let mood = t < T.p3 ? (t < T.p0 + 0.2 ? "hi" : "surprised") : "happy";
      if (t > T.trial + 0.4) mood = st.air ? "happy" : "hi";
      const l = V ? look(t, [[IRIS1, 0, -6], [T.trial, 0, -3]]) : look(t, [[IRIS1, -6, -4], [T.trial, -6, -1]]);
      mimo2.set({ x: L.mimo2.x, y: L.mimo2.y + out * L.mimo2.size, size: L.mimo2.size, scale: inn, ...st, mood, lx: l[0], ly: l[1], blink: idleBlink(t, 4) });
    }

    /* 3 */
    if (t >= T.s2Out && t < T.more + 0.3) {
      cap1.words.forEach((w, i) => wordState(w, t, T.cap1 + i * 0.1, T.s3Out + i * 0.03));
      feats.forEach((f) => {
        const t0 = T.feat + f.i * T.featStep;
        const s = popIn(t, t0) * (1 - E.inBack(prog(t, T.s3Out + f.i * 0.03, T.s3Out + 0.3 + f.i * 0.03)));
        if (s <= 0.001) { f.c.hide(); show(f.chip, false); return; }
        let st = { dy: Math.sin(t * 2.3 + f.i) * 4, sx: 1, sy: 1 };
        st = merge(st, hop(t, T.cap2 + 0.05 + (f.x / W) * 0.25, 0.36, L.featSize * 0.25));
        const mood = t < t0 + 0.35 ? "surprised" : st.air || t > T.cap2 ? "happy" : "hi";
        f.c.set({ x: f.x, y: f.y, size: L.featSize, scale: s, rot: (1 - s) * (f.i % 2 ? 20 : -20), ...st, mood, blink: idleBlink(t, f.i + 2) });
        const cs = popIn(t, t0 + 0.12, 0.38, 2) * clamp(s);
        show(f.chip, cs > 0.01);
        f.chip.style.transform = `translate(${f.x - (f.w * cs) / 2}px,${f.y + 18}px) scale(${cs})`;
      });
      cap2.words.forEach((w, i) => wordState(w, t, T.cap2 + i * 0.12, T.s3Out + 0.05));
      cap2Swash.set(E.inOutCubic(prog(t, T.cap2 + 0.15, T.cap2 + 0.5)) * (t < T.s3Out + 0.1 ? 1 : 0));
    }

    /* 4 */
    if (t >= T.s3Out && t < T.land + 0.2) {
      more.words.forEach((w, i) => wordState(w, t, T.more + i * 0.1, T.s4Out + i * 0.03));
      cards.forEach((cd, i) => {
        const t0 = i ? T.pro : T.plus;
        const p = E.outBack(prog(t, t0, t0 + 0.55), 1.4);
        const o = E.inBack(prog(t, T.s4Out + i * 0.05, T.s4Out + 0.4 + i * 0.05));
        const dy = (1 - p) * (H * 0.6) + o * H * 0.7;
        show(cd.box, t >= t0);
        cd.box.style.transform = `translate(${cd.pos.x}px,${cd.pos.y + dy}px) rotate(${(1 - p) * (i ? 8 : -8)}deg)`;
        const st = merge(hop(t, t0 + 0.6, 0.36, 60), hop(t, T.cap4 + 0.4 + i * 0.1, 0.36, 50));
        const sz = V ? 190 : 170;
        if (t < t0) return cd.c.hide();
        cd.c.set({ x: cd.pos.x + L.card.w - sz * 0.75, y: cd.pos.y + dy + 22, size: sz, rot: i ? 6 : -6, ...st, mood: st.air ? "happy" : t < t0 + 0.6 ? "surprised" : "hi", lx: i ? -4 : 4, ly: 2, blink: idleBlink(t, i + 8) });
      });
      cap3.words.forEach((w, i) => wordState(w, t, (i < 4 ? T.cap3 : T.cap4) + (i % 4) * 0.07, T.s4Out + 0.05));
      const sp = E.inOutCubic(prog(t, T.cap4 + 0.35, T.cap4 + 0.7)) * (t < T.s4Out + 0.1 ? 1 : 0);
      scribPath.style.strokeDashoffset = 1 - sp;
      show(scrib, sp > 0);
    }

    /* 5 */
    if (t >= T.s4Out) {
      const lk = L.lock;
      // Mimo drops in, lands on the downbeat, then slides aside for the wordmark
      const fall = E.inCubic(prog(t, T.s4Out + 0.3, T.mergeEnd));
      let x = W / 2, y = lerp(-lk.size * 0.3, lk.mimoY + 80, fall), size = lk.size * 1.2;
      let st = { dy: 0, sx: 1, sy: 1 };
      let mood = "surprised";
      if (t >= T.mergeEnd) {
        const w = wob(t, T.mergeEnd, 3, 5);
        st = { dy: 0, sx: 1 + 0.22 * w, sy: 1 - 0.26 * w };
        const p = E.inOutCubic(prog(t, T.word - 0.2, T.word + 0.35));
        const gap = lk.size * 0.05, total = lk.size * 0.7 + gap + M.wordW;
        x = lerp(W / 2, W / 2 - total / 2 + lk.size * 0.35, p);
        y = lerp(lk.mimoY + 80, lk.wordY + M.wordH * 0.32, p);
        size = lerp(lk.size * 1.2, lk.size, p);
        st = merge(st, hop(t, T.finalHop, 0.4, lk.size * 0.3));
        mood = t < T.mergeEnd + 0.35 || st.air || (t >= T.finalHop && t < T.finalHop + 0.6) ? "happy" : "hi";
        if (t >= T.wink && t < T.wink + 0.55) mood = "wink";
        M.mx = W / 2 - total / 2 + lk.size * 0.7 + gap;
      }
      const l = look(t, [[T.word + 0.1, 5, 1], [T.tagline, 2, 5], [T.url + 0.2, 0, 5], [T.finalHop + 0.6, 0, 0]]);
      show(mimo5.el, t >= T.s4Out + 0.3);
      if (t >= T.s4Out + 0.3) mimo5.set({ x, y, size, ...st, mood, lx: l[0], ly: l[1], blink: blinkAt(t, T.mergeEnd + 1.6) + blinkAt(t, T.end - 0.5) });
      const gap = lk.size * 0.05, total = lk.size * 0.7 + gap + M.wordW;
      wordmark.box.style.left = W / 2 - total / 2 + lk.size * 0.7 + gap + "px";
      wordmark.box.style.top = lk.wordY - M.wordH * 0.5 + "px";
      wordmark.words.forEach((w, i) => wordState(w, t, T.word + i * 0.08, null, 0.5));
      tagline.words.forEach((w, i) => wordState(w, t, T.tagline + i * 0.07, null));
      const us = popIn(t, T.url, 0.45, 2);
      show(url, us > 0.01);
      url.style.transform = `translate(${W / 2 - M.urlW / 2}px,${lk.urlY}px) scale(${us})`;
      row.forEach((r) => {
        const t0 = T.fam + r.i * 0.03;
        const s = popIn(t, t0, 0.4, 2.4);
        if (s <= 0.001) return r.c.hide();
        const x = W / 2 + (r.i - 6) * lk.rowDx;
        const st2 = hop(t, T.finalHop + Math.abs(r.i - 6) * 0.04, 0.34, lk.rowSize * 0.3);
        r.c.set({ x, y: lk.rowY, size: lk.rowSize, scale: s, ...st2, mood: st2.air ? "happy" : "hi", blink: idleBlink(t, r.i + 20), lx: (6 - r.i) * 0.5, ly: -3 });
      });
    }
  }

  K.start(render, measure);
})();
