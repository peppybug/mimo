/* MIMO launch spot. Every frame is a pure function of time: render(t) sets every element's
 * state for that moment, so the renderer can step through frames deterministically.
 * Layout lives in LAYOUTS (one entry per format); timing lives in timeline.js. */
(function () {
  const Q = new URLSearchParams(location.search);
  const FORMAT = Q.get("format") === "16x9" ? "16x9" : "9x16";
  const [W, H] = FORMAT === "16x9" ? [1920, 1080] : [1080, 1920];
  const { T, MSG1, MSG2, CHAR } = window.TIMELINE;
  const CRE = window.MIMO.creatures;
  const INK = "#201633", LIME = "#C6FF00", LAV = "#F5F0FF", LAV2 = "#ECE4FF", PS = "#8055E8", PD = "#6A3FD6", INK2 = "#4A3F60", INK3 = "#6B6182", LINE = "#E8E0F8";

  /* ---------------- maths ---------------- */
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, p) => a + (b - a) * p;
  const prog = (t, a, b) => clamp((t - a) / (b - a));
  const E = {
    outCubic: (x) => 1 - (1 - x) ** 3,
    inCubic: (x) => x ** 3,
    inOutCubic: (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2),
    outQuint: (x) => 1 - (1 - x) ** 5,
    inOutQuint: (x) => (x < 0.5 ? 16 * x ** 5 : 1 - (-2 * x + 2) ** 5 / 2),
    inQuart: (x) => x ** 4,
    outBack: (x, s = 1.9) => (x <= 0 ? 0 : 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2),
    inBack: (x, s = 1.7) => (s + 1) * x ** 3 - s * x ** 2,
  };
  /** Damped wobble after an impact at t0 (1 at impact, settles to 0). */
  const wob = (t, t0, freq = 3.4, decay = 6.5) => (t < t0 ? 0 : Math.exp(-decay * (t - t0)) * Math.cos(2 * Math.PI * freq * (t - t0)));
  /** Squash-and-stretch hop: anticipation, flight, landing wobble. */
  function hop(t, t0, dur, h) {
    const r = { dy: 0, sx: 1, sy: 1, air: false };
    if (t < t0 - 0.12) return r;
    if (t < t0) {
      const a = Math.sin(prog(t, t0 - 0.12, t0) * Math.PI * 0.5);
      r.sy = 1 - 0.14 * a; r.sx = 1 + 0.1 * a; return r;
    }
    if (t < t0 + dur) {
      const u = (t - t0) / dur;
      r.dy = -h * 4 * u * (1 - u); r.air = true;
      const s = 1 - Math.abs(2 * u - 1);
      r.sy = 1 + 0.12 * (1 - s); r.sx = 1 - 0.07 * (1 - s); return r;
    }
    const j = wob(t, t0 + dur);
    r.sy = 1 - 0.2 * j; r.sx = 1 + 0.15 * j; return r;
  }
  const blinkAt = (t, tb, w = 0.13) => clamp(1 - Math.abs(t - tb) / (w / 2));
  const merge = (...rs) => rs.reduce((a, r) => ({ dy: a.dy + r.dy, sx: a.sx * r.sx, sy: a.sy * r.sy, air: a.air || r.air }), { dy: 0, sx: 1, sy: 1, air: false });
  const ease2 = (t, from, to, t0, t1, fn = E.inOutCubic) => {
    const p = fn(prog(t, t0, t1));
    return [lerp(from[0], to[0], p), lerp(from[1], to[1], p)];
  };

  /* ---------------- layouts ---------------- */
  const L9 = {
    hero: { x: 540, y: 1735, size: 820 }, s1Zoom: 5.4, s1FocusDy: 0.115,
    title: { x: 84, y: 200, fs: 152, maxW: 912 },
    crewText: { x: 84, y: 250, fs: 120, maxW: 912 },
    crewMimo: { x: 540, y: 1250, size: 540 },
    crew: { pebble: { x: 245, y: 1660, size: 390 }, flick: { x: 200, y: 930, size: 360 }, moon: { x: 880, y: 900, size: 360 }, boot: { x: 845, y: 1670, size: 380 } },
    chat: { caption: { x: 84, y: 120, fs: 92, maxW: 912 }, card: { x: 56, y: 330, w: 968, h: 1470 } },
    uni: [
      ["nib", 150, 470, 210], ["flick", 420, 430, 250], ["drip", 690, 470, 220], ["bean", 940, 480, 200],
      ["lemon", 250, 780, 200], ["wedge", 560, 760, 180], ["scoop", 860, 790, 200],
      ["pebble", 155, 1470, 230], ["puddle", 420, 1450, 210], ["tofu", 680, 1460, 190], ["moon", 935, 1480, 230],
      ["boot", 175, 1835, 240], ["mimo", 540, 1855, 340], ["peanut", 905, 1820, 250],
    ],
    free: { y: 850, fs: 132, maxW: 960, noCardFs: 46 },
    row: { y: 1010, dx: 72, size: 96 },
    lock: { y: 1010, sizeBig: 420, size: 330, fs: 200, gap: 6, tagFs: 54, urlFs: 40 },
  };
  const L16 = {
    hero: { x: 1400, y: 1060, size: 700 }, s1Zoom: 13, s1FocusDy: 0.03,
    title: { x: 140, y: 230, fs: 150, maxW: 900 },
    crewText: { x: 140, y: 140, fs: 104, maxW: 1640 },
    crewMimo: { x: 960, y: 900, size: 400 },
    crew: { pebble: { x: 560, y: 940, size: 300 }, flick: { x: 300, y: 820, size: 280 }, moon: { x: 1360, y: 930, size: 300 }, boot: { x: 1630, y: 840, size: 290 } },
    chat: { caption: { x: 140, y: 200, fs: 96, maxW: 700 }, card: { x: 900, y: 60, w: 880, h: 960 } },
    uni: [
      ["nib", 170, 360, 190], ["flick", 430, 330, 220], ["drip", 1500, 330, 200], ["bean", 1760, 370, 190],
      ["lemon", 160, 660, 180], ["wedge", 1770, 650, 170], ["scoop", 330, 1000, 190],
      ["pebble", 600, 1040, 200], ["puddle", 1340, 1030, 190], ["tofu", 1590, 1040, 180], ["moon", 1780, 1000, 200],
      ["boot", 120, 1050, 200], ["mimo", 960, 1060, 260], ["peanut", 1110, 340, 200],
    ],
    free: { y: 400, fs: 128, maxW: 1300, noCardFs: 44 },
    row: { y: 600, dx: 96, size: 150 },
    lock: { y: 560, sizeBig: 360, size: 300, fs: 180, gap: 6, tagFs: 50, urlFs: 36 },
  };
  const L = FORMAT === "16x9" ? L16 : L9;

  /* ---------------- DOM helpers ---------------- */
  const stage = document.getElementById("stage");
  stage.style.width = W + "px";
  stage.style.height = H + "px";
  const el = (tag, cls, parent, style = {}) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    Object.assign(e.style, style);
    parent.appendChild(e);
    return e;
  };
  const show = (e, on) => (e.style.display = on ? "" : "none");
  const SWASH = "M6 30C40 12 120 8 200 12c40 2 72 6 92 14 6 10-4 22-22 24-70 8-170 6-240 2C12 50 0 42 6 30Z";

  /* ---------------- creatures (the site's real shapes and faces) ---------------- */
  function eyes(c, mood, lx, ly, blink) {
    const f = c.face, s = f.size, Lx = f.x - f.gap / 2, Rx = f.x + f.gap / 2, y = f.y, col = c.eye;
    const arc = (x, yy, w) => `<path d="M${x - w} ${yy + 3 * s}Q${x} ${yy - 9 * s} ${x + w} ${yy + 3 * s}" fill="none" stroke="${col}" stroke-width="${6 * s}" stroke-linecap="round"/>`;
    const open = (x, yy, rx, ry) => `<ellipse cx="${x}" cy="${yy}" rx="${rx}" ry="${ry}" fill="${col}"/>`;
    let h;
    if (mood === "happy") h = arc(Lx, y, 8 * s) + arc(Rx, y + s, 6.5 * s);
    else if (mood === "wink") h = arc(Lx, y, 8 * s) + open(Rx, y + s, 6 * s, 7.8 * s);
    else if (mood === "thinking") {
      const dx = 5 * s, dy = -6 * s;
      h = open(Lx + dx, y + dy, 7 * s, 8.5 * s) +
        `<path d="M${Rx + dx - 6 * s} ${y + dy}h${12 * s}" stroke="${col}" stroke-width="${5.5 * s}" stroke-linecap="round"/>` +
        `<path d="M${f.x + 4 * s} ${y + 20 * s}h${9 * s}" stroke="${col}" stroke-width="${4.5 * s}" stroke-linecap="round"/>`;
    } else if (mood === "surprised") {
      h = `<circle cx="${Lx - 2 * s}" cy="${y - 3 * s}" r="${9.5 * s}" fill="${col}"/><circle cx="${Rx + 2 * s}" cy="${y - 2 * s}" r="${8 * s}" fill="${col}"/>` +
        `<ellipse cx="${f.x}" cy="${y + 20 * s}" rx="${4.5 * s}" ry="${6 * s}" fill="${col}"/>`;
    } else h = open(Lx, y, 7.5 * s, 9.5 * s) + open(Rx, y + s, 6 * s, 7.8 * s);
    const k = mood === "hi" ? 1 - 0.9 * blink : 1;
    return `<g transform="rotate(${f.rot} ${f.x} ${f.y}) translate(${lx.toFixed(2)} ${ly.toFixed(2)}) translate(0 ${y}) scale(1 ${k.toFixed(3)}) translate(0 ${-y})">${h}</g>`;
  }

  class Creature {
    constructor(id, parent) {
      this.c = CRE[id];
      this.id = id;
      this.el = el("div", "abs", parent, { width: "200px", height: "200px" });
      this.el.innerHTML = `<svg viewBox="0 0 200 200" width="200" height="200" style="overflow:visible;display:block"><g><path d="${this.c.path}" fill="${this.c.color}"/><g></g></g></svg>`;
      this.body = this.el.querySelector("svg > g");
      this.face = this.body.lastChild;
      this.last = "";
    }
    /** x,y = feet (bottom centre) in px; size = px per 200 units. */
    set({ x, y, size, rot = 0, sx = 1, sy = 1, dy = 0, mood = "hi", lx = 0, ly = 0, blink = 0, op = 1, scale = 1 }) {
      const S = size * scale;
      if (S < 0.5 || op <= 0) return show(this.el, false);
      show(this.el, true);
      this.el.style.opacity = op;
      this.el.style.transform = `translate(${(x - S / 2).toFixed(2)}px,${(y + dy - S * 0.86).toFixed(2)}px) scale(${(S / 200).toFixed(5)})`;
      this.body.setAttribute("transform", `translate(100 172) rotate(${rot.toFixed(2)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(-100 -172)`);
      const f = eyes(this.c, mood, lx, ly, blink);
      if (f !== this.last) { this.face.innerHTML = f; this.last = f; }
    }
    hide() { show(this.el, false); }
    /** Where the eyes are, in px, for a given placement. */
    eyePoint(x, y, size) {
      const f = this.c.face;
      return [x + ((f.x - 100) / 200) * size, y - ((172 - f.y) / 200) * size];
    }
  }

  /* ---------------- type ---------------- */
  /** A block of display type; each word rises out of its own mask. */
  function Words(parent, lines, { x = 0, y = 0, fs = 120, align = "left", width, cls = "display", style = {} } = {}) {
    const box = el("div", "abs " + cls, parent, { left: x + "px", top: y + "px", fontSize: fs + "px", textAlign: align, ...style });
    if (width) box.style.width = width + "px";
    const words = [];
    lines.forEach((ln) => {
      const line = el("div", "line", box);
      ln.forEach((w, i) => {
        if (i) line.appendChild(document.createTextNode(" "));
        const m = el("span", "mask", line, { position: "relative", zIndex: 1 });
        const s = el("span", "w", m);
        s.textContent = w;
        words.push({ mask: m, span: s, line, text: w });
      });
    });
    return {
      box, words,
      fit(maxW) {
        // shrink until the widest line fits
        let f = parseFloat(box.style.fontSize);
        const widest = () => Math.max(...[...box.querySelectorAll(".line")].map((l) => { const m = l.querySelectorAll(".mask"); return m[m.length - 1].getBoundingClientRect().right - m[0].getBoundingClientRect().left; }));
        for (let i = 0; i < 60 && widest() > maxW; i++) box.style.fontSize = (f *= 0.97) + "px";
        return f;
      },
    };
  }
  /** Mask-rise in at tin, rise out at tout. */
  function wordState(w, t, tin, tout, dur = 0.42) {
    let y = 112;
    if (t >= tin) y = 112 * (1 - E.outQuint(prog(t, tin, tin + dur)));
    if (tout != null && t >= tout) y = -112 * E.inCubic(prog(t, tout, tout + 0.34));
    w.span.style.transform = `translateY(${y.toFixed(2)}%)`;
  }
  function Swash(line, word, color = LIME) {
    const s = el("div", "", line, { position: "absolute", zIndex: 0, pointerEvents: "none" });
    s.innerHTML = `<svg viewBox="0 0 300 60" preserveAspectRatio="none" style="width:100%;height:100%;display:block"><path d="${SWASH}" fill="${color}"/></svg>`;
    const place = () => {
      const m = word.mask;
      Object.assign(s.style, { left: m.offsetLeft - m.offsetWidth * 0.04 + "px", width: m.offsetWidth * 1.08 + "px", top: m.offsetTop + m.offsetHeight * 0.5 + "px", height: m.offsetHeight * 0.42 + "px" });
    };
    return { el: s, place, set: (p) => (s.style.clipPath = `inset(-10% ${(100 - 100 * p).toFixed(2)}% -10% -2%)`) };
  }
  function Chip(parent, text, fs) {
    const c = el("div", "abs body", parent, { fontSize: fs + "px", fontWeight: 700, background: LAV2, color: INK, padding: "0.36em 0.75em", borderRadius: "999px", whiteSpace: "nowrap", transformOrigin: "50% 0" });
    c.textContent = text;
    return {
      el: c,
      set(x, y, s, op = 1) {
        if (s <= 0.001 || op <= 0) return show(c, false);
        show(c, true);
        c.style.opacity = op;
        c.style.transform = `translate(${x - c.offsetWidth / 2}px,${y}px) scale(${s})`;
      },
    };
  }

  /* ================= build ================= */
  const world = el("div", "abs", stage, { width: W + "px", height: H + "px" });
  const scene1 = el("div", "abs", world);
  const chatLayer = el("div", "abs", stage, { width: W + "px", height: H + "px", overflow: "hidden" });
  const iris = el("div", "abs", stage, { background: PS, borderRadius: "50%" });
  const scene5 = el("div", "abs", stage, { width: W + "px", height: H + "px" });

  /* --- scenes 1–3 --- */
  const crewIds = ["pebble", "flick", "moon", "boot"];
  const crew = Object.fromEntries(crewIds.map((id) => [id, new Creature(id, scene1)]));
  const mimo = new Creature("mimo", scene1);
  const title = Words(scene1, [["Meet"], ["your", "new"], ["favorite"], ["AI."]], { x: L.title.x, y: L.title.y, fs: L.title.fs });
  const crewText = Words(scene1, [["A", "little"], ["personality."]], { x: L.crewText.x, y: L.crewText.y, fs: L.crewText.fs });
  const vibes = { mimo: "Friendly", pebble: "Focused", flick: "Playful", moon: "Calm", boot: "Go-getter" };
  const chips = Object.fromEntries(Object.keys(vibes).map((id) => [id, Chip(scene1, vibes[id], FORMAT === "16x9" ? 34 : 40)]));
  // "little" gets scribbled out and replaced by "lot of"
  const little = crewText.words[1];
  const scribble = el("div", "", little.line, { position: "absolute", zIndex: 2 });
  scribble.innerHTML = `<svg viewBox="0 0 200 60" preserveAspectRatio="none" style="width:100%;height:100%;display:block;overflow:visible"><path d="M4 38 L40 18 L30 44 L78 16 L66 46 L118 14 L104 46 L156 16 L146 42 L196 22" fill="none" stroke="${PS}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1" /></svg>`;
  const lotOf = el("span", "", little.line, { position: "absolute", zIndex: 1, display: "inline-block", whiteSpace: "nowrap", transformOrigin: "30% 80%" });
  lotOf.textContent = "lot of";
  const lotSwash = Swash(little.line, { mask: lotOf }, LIME);
  const titleSwash = Swash(title.words[3].line, title.words[3]);

  /* --- scene 4: chat --- */
  const C = L.chat;
  const chatBg = el("div", "abs", chatLayer, { width: W + "px", height: H + "px", background: LAV });
  const cap1 = Words(chatLayer, [["Ask", "anything."]], { x: C.caption.x, y: C.caption.y, fs: C.caption.fs });
  const cap2 = Words(chatLayer, [["Pick", "a", "vibe."]], { x: C.caption.x, y: C.caption.y, fs: C.caption.fs });
  const card = el("div", "abs", chatLayer, { left: C.card.x + "px", top: C.card.y + "px", width: C.card.w + "px", height: C.card.h + "px", background: "#fff", borderRadius: "64px", boxShadow: "0 50px 90px -50px rgba(32,22,51,.35)", transformOrigin: "50% 50%" });
  const V = FORMAT === "9x16";
  const pad = V ? 52 : 44, av = V ? 168 : 132, nameFs = V ? 64 : 50, subFs = V ? 42 : 34, inputH = V ? 156 : 128, inputFs = V ? 54 : 44, sendS = V ? 112 : 92;
  const avatarDisc = el("div", "abs", card, { left: pad + "px", top: pad + "px", width: av + "px", height: av + "px", borderRadius: "50%", background: LAV });
  const avMimo = new Creature("mimo", card);
  const avFlick = new Creature("flick", card);
  const nameBox = el("div", "abs", card, { left: pad + av + 32 + "px", top: pad + av / 2 - nameFs * 0.95 + "px" });
  const nameA = Words(nameBox, [["Mimo"]], { fs: nameFs, style: { letterSpacing: "-0.02em", fontWeight: 700 } });
  const nameB = Words(nameBox, [["Flick"]], { fs: nameFs, style: { letterSpacing: "-0.02em", fontWeight: 700 } });
  const subA = Words(nameBox, [["Friendly"]], { y: nameFs * 1.22, fs: subFs, cls: "body", style: { color: INK3, fontWeight: 600 } });
  const subB = Words(nameBox, [["Playful"]], { y: nameFs * 1.22, fs: subFs, cls: "body", style: { color: INK3, fontWeight: 600 } });
  el("div", "abs", card, { left: "0px", top: pad * 2 + av + "px", width: C.card.w + "px", height: "3px", background: LINE });
  const input = el("div", "abs body", card, { left: "36px", top: C.card.h - 36 - inputH + "px", width: C.card.w - 72 + "px", height: inputH + "px", border: `3px solid ${LINE}`, borderRadius: "999px", boxSizing: "border-box", display: "flex", alignItems: "center", paddingLeft: "52px", fontSize: inputFs + "px", fontWeight: 600 });
  const inputText = el("span", "", input);
  const caret = el("span", "", input, { display: "inline-block", width: "5px", height: inputFs * 1.15 + "px", background: PS, marginLeft: "4px", borderRadius: "2px" });
  const sendBtn = el("div", "abs", input, { left: "auto", right: "16px", top: "50%", width: sendS + "px", height: sendS + "px", marginTop: -sendS / 2 + "px", borderRadius: "50%", background: LIME, display: "grid", placeItems: "center" });
  sendBtn.innerHTML = `<svg viewBox="0 0 24 24" width="52" height="52"><path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  const headB = pad * 2 + av + 3, inputTop = C.card.h - 36 - inputH;
  const msgView = el("div", "abs", card, { top: headB + "px", width: C.card.w + "px", height: inputTop - headB + "px", overflow: "hidden" });
  const msgs = el("div", "abs", msgView, { width: C.card.w + "px" });
  const msgFs = V ? 58 : 42;
  function bubble(text, me) {
    const b = el("div", "abs body", msgs, {
      fontSize: msgFs + "px", fontWeight: 600, lineHeight: 1.3, padding: "0.5em 0.78em", borderRadius: me ? "1em 1em 0.26em 1em" : "1em 1em 1em 0.26em",
      background: me ? INK : LAV, color: me ? "#fff" : INK, maxWidth: C.card.w * 0.72 + "px", transformOrigin: me ? "100% 100%" : "0 100%", boxSizing: "border-box",
    });
    b.innerHTML = text;
    return b;
  }
  const m1 = bubble(MSG1, true), m2 = bubble(MSG2, true);
  const dots1 = bubble('<span class="d">●</span> <span class="d">●</span> <span class="d">●</span>', false);
  const dots2 = bubble('<span class="d">●</span> <span class="d">●</span> <span class="d">●</span>', false);
  [dots1, dots2].forEach((d) => Object.assign(d.style, { fontSize: "30px", letterSpacing: "0.1em", color: PS }));
  const plan = [["Mon", "Deep work"], ["Wed", "Gym + groceries"], ["Fri", "Nothing at all"]];
  const r1 = bubble(plan.map(([d, x]) => `<div class="row" style="display:flex;align-items:center;gap:0.5em;padding:0.18em 0"><span style="display:grid;place-items:center;width:1.05em;height:1.05em;border-radius:50%;background:${LIME};flex:none"><svg viewBox="0 0 24 24" width="62%" height="62%"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span style="font-family:Unbounded;font-weight:700;color:${PD};font-size:0.78em;width:2.7em">${d}</span><span>${x}</span></div>`).join(""), false);
  r1.style.maxWidth = C.card.w - 2 * pad + "px";
  const r2 = bubble("Done. Friday is now a <b style='font-weight:800'>dance party</b>.", false);
  const rows = [...r1.querySelectorAll(".row")];

  /* --- scene 5–6: the universe, the line-up and the lockup --- */
  const uni = L.uni.map(([id, x, y, size], i) => ({ id, x, y, size, i, c: new Creature(id, scene5) }));
  const free = Words(scene5, [["Free", "to"], ["get", "started."]], { x: 0, y: L.free.y, fs: L.free.fs, align: "center", width: W });
  const freeSwash = Swash(free.words[0].line, free.words[0]);
  const noCard = Words(scene5, [["No", "credit", "card", "needed."]], { x: 0, y: 0, fs: L.free.noCardFs, align: "center", width: W, cls: "body", style: { fontWeight: 600, color: INK2 } });
  // row order: Mimo in the middle
  const rowOrder = ["nib", "wedge", "bean", "flick", "drip", "pebble", "mimo", "moon", "puddle", "lemon", "boot", "peanut", "scoop", "tofu"];
  const wordmark = Words(scene5, [["m", "i", "m", "o"]], { x: 0, y: 0, fs: L.lock.fs, style: { letterSpacing: "-0.05em" } });
  wordmark.box.querySelectorAll(".line")[0].childNodes.forEach((n) => n.nodeType === 3 && (n.textContent = "")); // no spaces between letters
  // In the voice-over cut the end line is the one the voice says.
  const TAG = window.TIMELINE.VO_MODE ? ["Your", "AI,", "your", "way."] : ["Meet", "your", "new", "favorite", "AI."];
  const tagline = Words(scene5, [TAG], { x: 0, y: 0, fs: L.lock.tagFs, align: "center", width: W, cls: "body", style: { fontWeight: 700 } });
  const url = el("div", "abs", scene5, { fontFamily: "Unbounded", fontWeight: 600, fontSize: L.lock.urlFs + "px", color: INK, background: LIME, borderRadius: "999px", padding: "0.5em 1.1em", whiteSpace: "nowrap", letterSpacing: "-0.01em" });
  url.textContent = "peppybug.github.io/mimo";

  /* ---------------- measure once fonts are in ---------------- */
  let M = {};
  function measure() {
    title.fit(L.title.maxW);
    crewText.fit(L.crewText.maxW);
    titleSwash.place();
    // "lot of" sits where "little" is
    Object.assign(lotOf.style, { left: little.mask.offsetLeft + parseFloat(crewText.box.style.fontSize) * 0.1 + "px", top: little.mask.offsetTop + "px", font: "inherit", padding: "0.04em 0.04em 0.14em" });
    lotSwash.place();
    Object.assign(scribble.style, { left: little.mask.offsetLeft - 10 + "px", top: little.mask.offsetTop + little.mask.offsetHeight * 0.18 + "px", width: little.mask.offsetWidth + 20 + "px", height: little.mask.offsetHeight * 0.55 + "px" });
    cap1.fit(C.caption.maxW); cap2.fit(C.caption.maxW);
    free.fit(L.free.maxW);
    freeSwash.place();
    noCard.box.style.top = L.free.y + free.box.offsetHeight + 34 + "px";

    // chat stack
    const left = pad, right = C.card.w - pad;
    let y = 40;
    const put = (b, me) => {
      const w = b.offsetWidth, h = b.offsetHeight;
      const p = { x: me ? right - w : left, y, w, h };
      b.style.left = p.x + "px"; b.style.top = p.y + "px";
      return p;
    };
    M.m1 = put(m1, true); y += M.m1.h + 30;
    M.d1 = put(dots1, false); M.r1 = put(r1, false); y += M.r1.h + 30;
    M.m2 = put(m2, true); y += M.m2.h + 30;
    M.d2 = put(dots2, false); M.r2 = put(r2, false);
    M.scroll = Math.max(0, M.r2.y + M.r2.h + 40 - (inputTop - headB));

    // lockup geometry
    const lk = L.lock;
    const ww = wordmark.box.offsetWidth;
    const markW = (116 / 200) * lk.size;
    const total = markW + lk.gap + ww;
    const left0 = (W - total) / 2;
    M.lock = { mimoX: left0 + ((100 - 44) / 200) * lk.size, textX: left0 + markW + lk.gap };
    wordmark.box.style.left = M.lock.textX + "px";
    wordmark.box.style.top = lk.y - lk.fs * 0.93 + "px";
    tagline.box.style.top = lk.y + lk.fs * 0.32 + "px";
    url.style.left = (W - url.offsetWidth) / 2 + "px";
    url.style.top = lk.y + lk.fs * 0.32 + lk.tagFs * 1.9 + "px";
  }

  /* ================= render ================= */
  function setCamera(node, px, py, z, r = 0) {
    node.style.transform = `translate(${W / 2}px,${H / 2}px) scale(${z.toFixed(5)}) rotate(${r.toFixed(3)}deg) translate(${(-px).toFixed(2)}px,${(-py).toFixed(2)}px)`;
  }
  const look = (t, keys) => {
    // keys: [[time, lx, ly]] eased between
    let cur = [0, 0];
    for (const [k, x, y] of keys) if (t >= k) {
      const p = E.outCubic(prog(t, k, k + 0.14));
      cur = [lerp(cur[0], x, p), lerp(cur[1], y, p)];
    }
    return cur;
  };
  // per-creature idle blink schedule, deterministic
  const idleBlink = (t, seed) => {
    const period = 2.6 + (seed % 5) * 0.37;
    const ph = (t + seed * 0.61) % period;
    return blinkAt(ph, period - 0.2);
  };

  // Voice-over cut: the crew-scene hold spotlights Pebble ("Need to focus?"), then Flick ("Feeling creative?").
  const HOLD = T.spot1 != null;
  const SPOT_ON = { pebble: ["spot1", "spot2"], flick: ["spot2", "spotEnd"] };
  function spotlight(t, id) {
    if (!HOLD) return { op: 1, k: 1, e: 0 };
    const d = E.inOutCubic(prog(t, T.spot1, T.spot1 + 0.3)) * (1 - E.inOutCubic(prog(t, T.spotEnd, T.spotEnd + 0.35)));
    let e = 0;
    if (SPOT_ON[id]) { const [a, b] = SPOT_ON[id]; e = E.outBack(prog(t, T[a], T[a] + 0.45), 2.2) * (1 - E.inOutCubic(prog(t, T[b], T[b] + 0.3))); }
    const rest = d * (1 - clamp(e));
    return { op: 1 - 0.55 * rest, k: 1 - 0.05 * rest + 0.14 * e, e };
  }
  /** Where a creature looks during the hold: towards whoever is in the spotlight. */
  const spotLook = (x) => HOLD ? [[T.spot1 + 0.05, clamp((L.crew.pebble.x - x) / 60, -6, 6), 1], [T.spot2 + 0.05, clamp((L.crew.flick.x - x) / 60, -6, 6), -1], [T.spotEnd, 0, 0]] : [];

  function render(t) {
    const H0 = L.hero;
    const inScene1 = t < T.iris + 0.05;
    const inChat = t >= T.iris - 0.05 && t < T.chatOut + 0.6;
    const inScene5 = t >= T.chatOut + 0.15;
    show(world, inScene1);
    show(chatLayer, inChat);
    show(scene5, inScene5);
    stage.style.background = "#fff";
    world.style.background = t < T.pullStart + 0.06 ? PS : t < T.pullStart + 0.16 ? `color-mix(in srgb, ${PS} ${(100 * (1 - prog(t, T.pullStart + 0.06, T.pullStart + 0.16))).toFixed(1)}%, white)` : "transparent";

    /* ---------- 1–3 ---------- */
    if (inScene1) {
      // camera
      const [ex, ey] = mimo.eyePoint(H0.x, H0.y, H0.size);
      const fx = ex, fy = ey + L.s1FocusDy * H0.size;
      let px = W / 2, py = H / 2, z = 1, r = 0;
      if (t < T.pullEnd) {
        const p = E.inOutQuint(prog(t, T.pullStart, T.pullEnd));
        const z0 = L.s1Zoom * (1 + 0.025 * Math.min(t, T.pullStart));
        z = Math.exp(lerp(Math.log(z0), 0, p));
        // keep the focus point steady on screen while zooming out
        const q = (z0 / z - 1) / (z0 - 1 || 1);
        px = lerp(fx, W / 2, clamp(q)); py = lerp(fy, H / 2, clamp(q));
        r = lerp(-5, 0, E.outCubic(p));
      }
      if (t >= T.dive) {
        const p = E.inQuart(prog(t, T.dive, T.iris));
        const M0 = L.crewMimo;
        const bx = M0.x, by = M0.y - 0.3 * M0.size;
        z = Math.exp(lerp(0, Math.log(16), p));
        px = lerp(W / 2, bx, E.outCubic(prog(t, T.dive, T.iris - 0.15)));
        py = lerp(H / 2, by, E.outCubic(prog(t, T.dive, T.iris - 0.15)));
        r = lerp(0, 6, p);
      }
      setCamera(world, px, py, z, r);

      // Mimo
      let pos = [H0.x, H0.y], size = H0.size, mood = "hi";
      let st = { dy: 0, sx: 1, sy: 1 };
      const lk = look(t, [[T.lookR, 5, 0], [T.lookL, -5, 1], [T.lookC, 0, 0], [T.w1 + 0.1, -4, -5], [T.titleOut, 0, -2], [T.pebble, -4, 3], [T.boot, 4, 3], [T.scribble, -2, -6], [T.crewHop1 - 0.2, 0, 0]]);
      let blink = blinkAt(t, T.blink1) + blinkAt(t, T.blink2) + blinkAt(t, 2.95) + blinkAt(t, 5.9) + blinkAt(t, 7.85);
      const land = wob(t, T.pullEnd);
      st.sy = 1 - 0.12 * land; st.sx = 1 + 0.09 * land;
      const h1 = hop(t, T.hop1, 0.4, 0.2 * H0.size);
      st = merge(st, h1);
      if (t >= T.hop1 - 0.05 && t < T.hop1 + 0.6) mood = "happy";
      if (t >= T.titleOut) {
        const p = E.inOutCubic(prog(t, T.titleOut, T.titleOut + 0.55));
        const M0 = L.crewMimo;
        pos = [lerp(H0.x, M0.x, p), lerp(H0.y, M0.y, p)];
        size = lerp(H0.size, M0.size, p);
        st.dy -= Math.sin(Math.PI * p) * 0.18 * M0.size;
        st = merge(st, { dy: 0, sx: 1 + 0.12 * wob(t, T.titleOut + 0.55), sy: 1 - 0.16 * wob(t, T.titleOut + 0.55) });
        if (t > T.scribble && t < T.lotOf + 0.3) mood = "surprised";
        [T.crewHop1, T.crewHop2].forEach((th) => (st = merge(st, hop(t, th, 0.4, 0.22 * M0.size))));
        if (t >= T.crewHop1 - 0.1) mood = "happy";
      }
      const ms = spotlight(t, "mimo");
      let mlk = lk;
      if (HOLD && t >= T.spot1) {
        mlk = look(t, [[0, lk[0], lk[1]], ...spotLook(L.crewMimo.x)]);
        mood = t < T.spotEnd ? "hi" : "happy";
      }
      mimo.set({ x: pos[0], y: pos[1], size, ...st, mood, lx: mlk[0], ly: mlk[1], blink, scale: ms.k, op: t < T.dive ? ms.op : 1 });
      chips.mimo.set(pos[0], pos[1] + 22, E.outBack(prog(t, T.crewText2, T.crewText2 + 0.4)), ms.op);

      // crew
      crewIds.forEach((id, i) => {
        const P = L.crew[id], t0 = T[id];
        const s = E.outBack(prog(t, t0, t0 + 0.42), 2.2);
        if (t < t0) { crew[id].hide(); chips[id].set(0, 0, 0); return; }
        let cs = { dy: 0, sx: 1, sy: 1 };
        [T.crewHop1, T.crewHop2].forEach((th) => (cs = merge(cs, hop(t, th + i * 0.03, 0.4, 0.22 * P.size))));
        const idle = Math.sin((t - t0) * 2.4 + i) * 0.012;
        let m = t < t0 + 0.45 ? "surprised" : "hi";
        if (t >= T.crewHop1 - 0.1) m = "happy";
        const sp = spotlight(t, id);
        let rot = (1 - s) * (i % 2 ? 20 : -20);
        if (HOLD && t >= T.spot1 - 0.1) {
          m = "hi";
          if (id === "pebble" && t >= T.spot1 + 0.1 && t < T.pebbleHop - 0.1) m = "thinking";
          if (id === "pebble") { cs = merge(cs, hop(t, T.pebbleHop, 0.42, 0.3 * P.size)); if (t >= T.pebbleHop - 0.1 && t < T.spot2 + 0.2) m = "happy"; }
          if (id === "flick") {
            if (t >= T.spot2 && t < T.spot2 + 0.35) m = "surprised";
            else if (t >= T.spot2 + 0.35 && t < T.spotEnd + 0.3) m = t >= T.flickHop2 + 0.5 ? "wink" : "happy";
            rot += 16 * wob(t, T.flickSpin, 2.6, 3.2);
            [T.flickHop, T.flickHop2].forEach((th) => (cs = merge(cs, hop(t, th, 0.4, 0.3 * P.size))));
          }
          if (t >= T.spotEnd + 0.1) m = "happy";
        }
        const l = look(t, [[t0 + 0.5, (L.crewMimo.x - P.x) / 90, -1], [T.scribble, -3, -5], ...(sp.e > 0.5 ? [] : spotLook(P.x))]);
        crew[id].set({ x: P.x, y: P.y, size: P.size, scale: s * sp.k, rot, dy: cs.dy, sx: cs.sx * (1 - idle), sy: cs.sy * (1 + idle), mood: m, lx: l[0], ly: l[1], blink: idleBlink(t, i + 3), op: sp.op });
        chips[id].set(P.x, P.y + 22, E.outBack(prog(t, t0 + 0.12, t0 + 0.5)) * (1 + 0.18 * sp.e), sp.op);
      });

      // type
      [T.w1, T.w2, T.w2 + 0.12, T.w3, T.w4].forEach((tin, i) => wordState(title.words[i], t, tin, T.titleOut + i * 0.04));
      titleSwash.set(E.inOutCubic(prog(t, T.swash, T.swash + 0.34)) * (t < T.titleOut + 0.12 ? 1 : 0));
      wordState(crewText.words[0], t, T.crewText1, null);
      wordState(crewText.words[2], t, T.crewText2, null);
      // "little" → scribbled → replaced by "lot of"
      wordState(little, t, T.crewText1 + 0.08, null);
      const gone = E.inBack(prog(t, T.lotOf - 0.05, T.lotOf + 0.12));
      little.span.style.opacity = 1 - gone;
      little.span.style.transform += ` scale(${1 - gone * 0.6})`;
      const sp = E.inOutCubic(prog(t, T.scribble, T.scribble + 0.3));
      scribble.querySelector("path").style.strokeDashoffset = 1 - sp;
      scribble.style.opacity = t < T.lotOf ? 1 : 1 - prog(t, T.lotOf, T.lotOf + 0.1);
      show(scribble, t >= T.scribble);
      const lo = E.outBack(prog(t, T.lotOf, T.lotOf + 0.45), 2.4);
      lotOf.style.transform = `scale(${lo}) rotate(${(1 - lo) * -8}deg)`;
      show(lotOf, t >= T.lotOf);
      lotSwash.set(E.inOutCubic(prog(t, T.lotOf + 0.15, T.lotOf + 0.5)));
    }

    /* ---------- 4: dive → chat ---------- */
    // iris: purple fills the screen, then closes onto Mimo's avatar
    if (t >= T.iris - 0.05 && t < T.irisEnd + 0.02) {
      const cx = C.card.x + pad + av / 2, cy = C.card.y + pad + av / 2;
      const R0 = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + 10;
      const p = E.inOutCubic(prog(t, T.iris, T.irisEnd));
      const R = lerp(R0, 0, p);
      show(iris, R > 0.5);
      Object.assign(iris.style, { width: 2 * R + "px", height: 2 * R + "px", transform: `translate(${cx - R}px,${cy - R}px)` });
    } else show(iris, false);

    if (inChat) {
      const out = E.inCubic(prog(t, T.chatOut, T.chatOut + 0.5));
      chatBg.style.opacity = 1 - E.inOutCubic(prog(t, T.chatOut + 0.1, T.chatOut + 0.45));
      card.style.transform = `translateY(${(out * H * 1.05).toFixed(1)}px) rotate(${(out * 9).toFixed(2)}deg)`;
      const settle = E.outBack(prog(t, T.iris, T.irisEnd + 0.1), 1.2);
      card.style.opacity = clamp(prog(t, T.iris, T.iris + 0.15));
      card.style.transform += ` scale(${lerp(0.96, 1, settle)})`;

      [0, 1].forEach((i) => wordState(cap1.words[i], t, T.caption1 + i * 0.12, T.caption2 - 0.1 + i * 0.04));
      [0, 1, 2].forEach((i) => wordState(cap2.words[i], t, T.caption2 + 0.15 + i * 0.1, T.chatOut + i * 0.04));

      // avatar + names
      const avX = pad + av / 2, avY = pad + av * 0.86;
      const mOut = E.inBack(prog(t, T.swapOut, T.swapOut + 0.22));
      let ms = { dy: 0, sx: 1, sy: 1 };
      ms = merge(ms, hop(t, T.reply1 + 0.05, 0.36, 40));
      const mMood = t >= T.think1 && t < T.reply1 ? "thinking" : t >= T.reply1 && t < T.reply1 + 0.9 ? "happy" : "hi";
      const ml = look(t, [[T.type1, 3, 2], [T.send1, 4, 4], [T.reply1 + 0.9, 3, 3], [T.type2, 4, 5]]);
      avMimo.set({ x: avX, y: avY, size: av * 0.95, scale: E.outBack(prog(t, T.irisEnd - 0.08, T.irisEnd + 0.3), 2.2) * (1 - mOut), rot: mOut * -40, ...ms, mood: mMood, lx: ml[0], ly: ml[1], blink: idleBlink(t, 2) });
      let fs = { dy: 0, sx: 1, sy: 1 };
      fs = merge(fs, hop(t, T.flickHop1, 0.4, 60), hop(t, T.flickHop1 + 0.5, 0.36, 40));
      const fMood = t < T.swapIn + 0.35 ? "surprised" : t >= T.think2 && t < T.reply2 ? "thinking" : t >= T.reply2 ? "happy" : "hi";
      avFlick.set({ x: avX, y: avY, size: av * 0.95, scale: E.outBack(prog(t, T.swapIn, T.swapIn + 0.4), 2.4), rot: (1 - E.outCubic(prog(t, T.swapIn, T.swapIn + 0.4))) * 30, ...fs, mood: fMood, lx: 3, ly: 3, blink: idleBlink(t, 7) });
      wordState(nameA.words[0], t, T.irisEnd, T.swapOut);
      wordState(subA.words[0], t, T.irisEnd + 0.06, T.swapOut + 0.04);
      wordState(nameB.words[0], t, T.swapIn + 0.05, null);
      wordState(subB.words[0], t, T.swapIn + 0.11, null);

      // typing
      const typed = (msg, t0, tsend) => (t < t0 || t >= tsend ? "" : msg.slice(0, Math.min(msg.length, Math.floor((t - t0) / CHAR) + 1)));
      const txt = typed(MSG1, T.type1, T.send1) || typed(MSG2, T.type2, T.send2);
      inputText.textContent = txt || "Message " + (t >= T.swapIn ? "Flick" : "Mimo") + "…";
      inputText.style.color = txt ? INK : INK3;
      caret.style.opacity = txt || Math.floor(t * 2.2) % 2 === 0 ? 1 : 0;
      show(caret, !!txt || (t > T.type1 - 0.4 && t < T.send2));
      const press = Math.max(blinkAt(t, T.send1 + 0.04, 0.16), blinkAt(t, T.send2 + 0.04, 0.16));
      sendBtn.style.transform = `scale(${1 - 0.14 * press})`;

      const pop = (b, t0, t1) => {
        if (t < t0 || (t1 != null && t >= t1)) return show(b, false);
        show(b, true);
        const s = E.outBack(prog(t, t0, t0 + 0.4), 2);
        b.style.transform = `scale(${s.toFixed(4)})`;
      };
      msgs.style.transform = `translateY(${(-M.scroll * E.inOutCubic(prog(t, T.send2, T.send2 + 0.5))).toFixed(1)}px)`;
      pop(m1, T.send1); pop(m2, T.send2);
      pop(dots1, T.think1, T.reply1); pop(dots2, T.think2, T.reply2);
      [dots1, dots2].forEach((d) => d.querySelectorAll(".d").forEach((s, i) => (s.style.opacity = 0.35 + 0.65 * Math.max(0, Math.sin(t * 9 - i * 0.9)))));
      pop(r1, T.reply1); pop(r2, T.reply2);
      rows.forEach((rw, i) => {
        const p = E.outCubic(prog(t, T.reply1 + 0.1 + i * 0.15, T.reply1 + 0.45 + i * 0.15));
        rw.style.opacity = p;
        rw.style.transform = `translateX(${(1 - p) * -24}px)`;
        const chk = rw.firstChild;
        chk.style.transform = `scale(${E.outBack(prog(t, T.reply1 + 0.1 + i * 0.15, T.reply1 + 0.45 + i * 0.15), 2.6)})`;
      });
    }

    /* ---------- 5–6: universe, line-up, lockup ---------- */
    if (inScene5) {
      const rowY = L.row.y;
      uni.forEach((u) => {
        const t0 = T.pops + u.i * T.popStep;
        if (t < t0) return u.c.hide();
        const s = E.outBack(prog(t, t0, t0 + 0.42), 2.2);
        let st = { dy: Math.sin(t * 2.2 + u.i * 1.3) * u.size * 0.015, sx: 1, sy: 1 };
        [T.ripple1, T.ripple2, T.ripple3].forEach((r) => (st = merge(st, hop(t, r + (u.x / W) * 0.3, 0.38, u.size * 0.24))));
        let mood = t < t0 + 0.4 ? "surprised" : st.air ? "happy" : "hi";
        if (t > T.ripple1 - 0.1 && t < T.freeOut) mood = st.air || ((t - T.ripple1) % 0.5) < 0.42 ? "happy" : "hi";
        let x = u.x, y = u.y, size = u.size, rot = (1 - s) * (u.i % 2 ? 24 : -24), scale = s;
        let lx = (W / 2 - u.x) / 120, ly = (L.free.y + 120 - u.y) / 160;
        let blink = idleBlink(t, u.i + 11);

        // fly into a row
        const ri = rowOrder.indexOf(u.id);
        const rx = W / 2 + (ri - 6) * L.row.dx;
        const pr = E.inOutCubic(prog(t, T.row + ri * 0.035, T.row + 0.72 + ri * 0.035));
        if (pr > 0) {
          x = lerp(u.x, rx, pr); y = lerp(u.y, rowY, pr); size = lerp(u.size, L.row.size, pr);
          st.dy *= 1 - pr; st.dy -= Math.sin(Math.PI * pr) * 120;
          rot = 0; mood = pr < 1 ? "surprised" : "hi"; lx = lerp(lx, 0, pr); ly = lerp(ly, 0, pr);
          const lw = wob(t, T.row + 0.72 + ri * 0.035);
          st.sx *= 1 + 0.12 * lw; st.sy *= 1 - 0.16 * lw;
          blink = blinkAt(t, T.blinkWave + ri * 0.025 + 0.06, 0.16);
        }
        // merge into Mimo
        const pm = E.inCubic(prog(t, T.merge + Math.abs(ri - 6) * 0.02, T.mergeEnd));
        if (pm > 0) {
          x = lerp(x, W / 2, pm); mood = "surprised";
          if (u.id !== "mimo") scale = 1 - pm;
          else size = lerp(L.row.size, L.lock.sizeBig, E.inOutCubic(pm));
          st.sx *= 1 + 0.25 * Math.sin(pm * Math.PI); st.sy *= 1 - 0.18 * Math.sin(pm * Math.PI);
        }
        if (u.id === "mimo" && t >= T.mergeEnd) {
          const lk = L.lock;
          const p = E.inOutCubic(prog(t, T.word - 0.15, T.word + 0.4));
          x = lerp(W / 2, M.lock.mimoX, p); y = lerp(rowY, lk.y, p);
          size = lerp(lk.sizeBig, lk.size, p);
          const w = wob(t, T.mergeEnd, 3, 5);
          st = { dy: 0, sx: 1 + 0.2 * w, sy: 1 - 0.24 * w };
          st = merge(st, hop(t, T.finalHop, 0.4, lk.size * 0.3));
          mood = t < T.mergeEnd + 0.35 ? "happy" : st.air || (t >= T.finalHop && t < T.finalHop + 0.65) ? "happy" : "hi";
          if (t >= T.wink && t < T.wink + 0.55) mood = "wink";
          const l2 = look(t, [[T.word + 0.1, 5, 1], [T.tagline, 2, 5], [T.url + 0.2, 0, 4], [T.finalHop + 0.6, 0, 0]]);
          lx = l2[0]; ly = l2[1];
          blink = blinkAt(t, T.mergeEnd + 1.05) + blinkAt(t, T.end - 0.4);
          scale = 1;
        }
        if (u.id !== "mimo" && pm >= 1) return u.c.hide();
        u.c.set({ x, y, size, rot, scale, ...st, mood, lx, ly, blink });
      });

      [0, 1, 2, 3].forEach((i) => wordState(free.words[i], t, [T.free1, T.free1 + 0.12, T.free2, T.free2 + 0.12][i], T.freeOut + i * 0.04));
      freeSwash.set(E.inOutCubic(prog(t, T.swash2, T.swash2 + 0.34)) * (t < T.freeOut + 0.1 ? 1 : 0));
      noCard.words.forEach((w, i) => wordState(w, t, T.noCard + i * 0.05, T.freeOut + 0.05));
      wordmark.words.forEach((w, i) => wordState(w, t, T.word + i * 0.08, null, 0.5));
      tagline.words.forEach((w, i) => wordState(w, t, window.TIMELINE.VO_MODE ? T.tagline + 0.25 + (i < 2 ? i * 0.15 : 0.85 + (i - 2) * 0.15) : T.tagline + i * 0.06, null));
      const us = E.outBack(prog(t, T.url, T.url + 0.45), 2);
      show(url, t >= T.url);
      url.style.transform = `scale(${us})`;
      url.style.transformOrigin = "50% 50%";
    }
  }

  window.FORMAT = { name: FORMAT, W, H };
  window.renderFrame = render;
  window.READY = Promise.all(["800 100px Unbounded", "700 100px Unbounded", "600 100px Unbounded", "600 100px Figtree", "700 100px Figtree", "800 100px Figtree"].map((f) => document.fonts.load(f))).then(() => document.fonts.ready).then(() => {
    measure();
    render(0);
    return true;
  });
  // preview: ad.html?t=3.2
  if (Q.has("t")) window.READY.then(() => render(parseFloat(Q.get("t"))));
})();
