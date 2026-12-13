/* Shared toolkit for the MIMO spots: easing, the real creatures, masked type and a few helpers.
 * Pulled out of ad.js (which keeps its own copy) so new spots stay short. Exposes window.KIT.
 * A spot sets window.SPOT_FORMAT ("9x16" | "16x9") from the URL; KIT.W / KIT.H follow it. */
(function () {
  const Q = new URLSearchParams(location.search);
  const FORMAT = Q.get("format") === "16x9" ? "16x9" : "9x16";
  const [W, H] = FORMAT === "16x9" ? [1920, 1080] : [1080, 1920];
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
  const setText = (e, s) => (e.textContent = s);
  /** Pop scale: 0 before t0, springs to 1. */
  const popIn = (t, t0, d = 0.42, s = 2.2) => (t < t0 ? 0 : E.outBack(prog(t, t0, t0 + d), s));
  const popOut = (t, t0, d = 0.25) => 1 - E.inBack(prog(t, t0, t0 + d));

  window.KIT = {
    Q, FORMAT, W, H, V: FORMAT === "9x16", CRE, C: { INK, LIME, LAV, LAV2, PS, PD, INK2, INK3, LINE },
    clamp, lerp, prog, E, wob, hop, blinkAt, merge, ease2, stage, el, show, SWASH, Creature, Words, wordState, Swash, look, idleBlink, setText, popIn, popOut,
    /** Wait for the fonts, run measure(), then expose renderFrame. */
    start(render, measure = () => {}) {
      window.FORMAT = { name: FORMAT, W, H };
      window.renderFrame = render;
      window.READY = Promise.all(["800 100px Unbounded", "700 100px Unbounded", "600 100px Unbounded", "600 100px Figtree", "700 100px Figtree", "800 100px Figtree"].map((f) => document.fonts.load(f)))
        .then(() => document.fonts.ready)
        .then(() => { measure(); render(0); return true; });
      if (Q.has("t")) window.READY.then(() => render(parseFloat(Q.get("t"))));
    },
  };
})();
