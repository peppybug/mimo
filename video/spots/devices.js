/* "Every screen." A 24.5 s spot: one MIMO chat that follows you from device to device. No URL; it ends on "Coming soon".
 *
 *  0.0–3.75   On lavender, a laptop: "At your desk." A weekend in Lisbon gets planned.
 *  3.75–7.5   On lime, a phone: "On the go." The same chat, carrying on.
 *  7.5–12.5   On white, a foldable: "Fold it." It swings open: "Unfold it." The answer gets room to breathe.
 * 12.5–17.0   The open foldable grows into a tablet, on blush: "On the couch." The plan becomes a checklist.
 * 17.0–19.0   On ink, all four together: "One MIMO. Every screen."
 * 19.0–24.5   Lockup, held for a good few seconds: Mimo, the wordmark, "Same chat, every screen.", "Coming soon".
 *
 * Every hand-off takes the same TR seconds: the old device eases up and away while the next glides in from below.
 * The devices are drawn here (no product photos, no brand marks). MIMO runs in the browser, so the laptop shows a
 * browser window. Music markers (dive, irisEnd, chatOut, freeOut, mergeEnd, finalHop) are read by audio.py. */
(function () {
  const K = window.KIT;
  const { W, H, V, E, C, CRE, el, show, prog, lerp, wob, hop, merge, blinkAt, idleBlink, look, popIn, wordState, Words, Swash, Creature } = K;
  const BLUSH = "#FFE6F1";

  /* ---------------- timeline (120 BPM) ---------------- */
  const T = {
    end: 24.5,
    lapIn: 0.0, cap1: 0.5, m1: 1.0, ty1: 1.5, m2: 2.0, s1Out: 3.75,
    cap2: 4.5, m3: 5.0, ty2: 5.5, m4: 6.0, s2Out: 7.5,
    cap3: 8.25, m5: 8.75, unfold: 9.25, opened: 10.0, ty3: 10.5, m6: 11.0, s3Out: 12.5,
    cap4: 13.5, m7: 14.0, ty4: 14.4, m8: 14.9, tick0: 15.5, s4Out: 17.0,
    one: 17.5, every: 18.0, s5Out: 19.0,
    word: 20.0, tagline: 20.5, chip: 21.25, fam: 21.5, finalHop: 22.25, wink: 23.25,
  };
  Object.assign(T, { dive: 8.0, irisEnd: 8.0, chatOut: 12.5, freeOut: 17.0, mergeEnd: 19.5 });
  const TR = 0.8; // every hand-off between devices takes the same, unhurried time

  const CUES = [];
  const cue = (t, sfx, o = {}) => CUES.push({ t: +t.toFixed(4), sfx, ...o });
  cue(0.05, "whoosh", { dur: 0.5, dir: "up" });
  [T.cap1, T.cap2, T.cap3, T.opened, T.cap4].forEach((t, i) => cue(t, "word", { note: [0, 4, 7, 12, 9][i], gain: 0.7 }));
  [T.m1, T.m3, T.m5, T.m7].forEach((t) => cue(t, "send", { gain: 0.8 }));
  [T.ty1, T.ty2, T.ty3, T.ty4].forEach((t) => cue(t, "blip", { gain: 0.35, note: 7 }));
  [T.m2, T.m4, T.m6, T.m8].forEach((t, i) => cue(t, "pop", { note: [7, 9, 12, 14][i] }));
  [T.s1Out, T.s2Out].forEach((t) => { cue(t, "whoosh", { dur: 0.7, dir: "up" }); cue(t + 0.85, "boing", { note: 5, gain: 0.45 }); });
  cue(T.s3Out, "swish", { dur: 0.8 });
  cue(T.s3Out + 0.85, "boing", { note: 7, gain: 0.45 });
  cue(T.unfold, "swish", { dur: 0.6 });
  cue(T.opened, "thump", { gain: 0.8 });
  cue(T.opened + 0.02, "impact", { gain: 0.5 });
  [0, 1, 2].forEach((i) => cue(T.m6 + 0.25 + i * 0.25, "blip", { gain: 0.4, note: 12 + i * 2 }));
  [0, 1, 2, 3].forEach((i) => cue(T.tick0 + i * 0.25, "check", { note: 7 + i * 2, gain: 0.7 }));
  cue(T.s4Out, "whoosh", { dur: 0.5, dir: "out" });
  cue(T.s4Out + 0.55, "impact", { gain: 0.6 });
  [T.one, T.every].forEach((t, i) => cue(t, "word", { note: [0, 7][i] }));
  cue(T.every + 0.45, "swish", { dur: 0.35 });
  cue(T.s5Out, "riser", { dur: T.mergeEnd - T.s5Out });
  cue(T.mergeEnd, "impact");
  for (let i = 0; i < 4; i++) cue(T.word + i * 0.08, "key", { seed: 90 + i, gain: 1.4 });
  cue(T.tagline, "word", { note: 4, gain: 0.5 });
  cue(T.chip, "pop", { note: 12, gain: 0.6 });
  for (let i = 0; i < 13; i++) cue(T.fam + i * 0.03, "blip", { gain: 0.22, pan: i / 6 - 1, note: i });
  cue(T.finalHop + 0.4, "chime");
  cue(T.wink, "blip", { gain: 0.6 });
  window.TIMELINE = { T };
  window.CUES = CUES;
  window.VO = [];

  /* ---------------- styles for the screens ---------------- */
  const css = document.createElement("style");
  css.textContent = `
    .dev { position:absolute; left:0; top:0; transform-origin:0 0; }
    .scr { position:absolute; overflow:hidden; font-family:Figtree,sans-serif; color:${C.INK}; background:#FBF9FF; display:flex; flex-direction:column; line-height:1.35; font-weight:500; }
    .row { display:flex; flex:1; min-height:0; }
    .side { background:${C.LAV}; border-right:1px solid ${C.LINE}; display:flex; flex-direction:column; padding:1.1em .8em; gap:.2em; flex-shrink:0; }
    .logo { display:flex; align-items:center; gap:.35em; font:800 1.2em Unbounded,sans-serif; letter-spacing:-.04em; padding:0 .3em .7em; }
    .logo .av { width:1.5em; height:1.5em; }
    .new { background:${C.INK}; color:#fff; border-radius:999px; padding:.55em 1em; font-weight:700; margin-bottom:.9em; }
    .hist { padding:.5em .8em; border-radius:.8em; color:${C.INK2}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .hist.on { background:#fff; color:${C.INK}; font-weight:700; box-shadow:0 .3em 1em -.7em rgba(32,22,51,.4); }
    .lab { font:700 .62em Unbounded,sans-serif; letter-spacing:.08em; color:${C.INK3}; text-transform:uppercase; padding:.4em 1.3em; }
    .main { flex:1; display:flex; flex-direction:column; min-width:0; }
    .hdr { display:flex; align-items:center; justify-content:space-between; padding:.9em 1.2em .5em; font-weight:700; }
    .pill { display:flex; align-items:center; gap:.4em; background:#fff; border-radius:999px; padding:.3em .9em .3em .3em; font:700 .9em Unbounded,sans-serif; box-shadow:0 .3em 1em -.6em rgba(32,22,51,.45); }
    .pill .av { width:1.6em; height:1.6em; }
    .rb { width:2.4em; height:2.4em; border-radius:50%; background:#fff; display:grid; place-items:center; box-shadow:0 .3em 1em -.6em rgba(32,22,51,.45); }
    .msgs { flex:1; min-height:0; display:flex; flex-direction:column; justify-content:flex-end; padding:0 1.1em .6em; overflow:hidden; }
    .msgs.narrow { padding-left:12%; padding-right:12%; }
    .it { padding-top:.65em; flex-shrink:0; }
    .me { margin-left:auto; width:fit-content; max-width:80%; background:${C.INK}; color:#fff; border-radius:1.2em 1.2em .35em 1.2em; padding:.6em .95em; transform-origin:100% 100%; }
    .ai { display:flex; align-items:flex-end; gap:.45em; transform-origin:0 100%; }
    .ai .av { width:1.9em; height:1.9em; flex-shrink:0; }
    .bub { background:#fff; border-radius:1.2em 1.2em 1.2em .35em; padding:.6em .95em; max-width:80%; box-shadow:0 .4em 1.2em -.7em rgba(32,22,51,.35); }
    .dots { display:flex; gap:.3em; padding:.25em .1em; }
    .dots i { width:.5em; height:.5em; border-radius:50%; background:${C.PS}; display:block; }
    .li { display:flex; gap:.5em; margin-top:.35em; }
    .li b { color:${C.PD}; }
    .card h5 { margin:0 0 .45em; font:800 .95em Unbounded,sans-serif; letter-spacing:-.02em; }
    .ck { display:flex; align-items:center; gap:.55em; padding:.28em 0; }
    .box { width:1.15em; height:1.15em; border-radius:.35em; border:.12em solid ${C.LAV2}; display:grid; place-items:center; flex-shrink:0; }
    .box svg { width:.8em; height:.8em; }
    .cmp { display:flex; align-items:center; gap:.5em; padding:.4em 1.1em 1.1em; }
    .cmp.narrow { padding-left:12%; padding-right:12%; }
    .plus { width:2.4em; height:2.4em; border-radius:50%; background:#fff; display:grid; place-items:center; box-shadow:0 .3em 1em -.6em rgba(32,22,51,.45); flex-shrink:0; }
    .field { flex:1; height:2.4em; border-radius:999px; background:#fff; border:1px solid ${C.LINE}; display:flex; align-items:center; justify-content:space-between; padding:0 .3em 0 1em; color:${C.INK3}; min-width:0; white-space:nowrap; }
    .send { width:1.9em; height:1.9em; border-radius:50%; background:${C.INK}; display:grid; place-items:center; }
    .stat { display:flex; justify-content:space-between; align-items:center; padding:.8em 1.5em 0; font-weight:700; font-size:.8em; }
    .bars { display:flex; align-items:flex-end; gap:.15em; }
    .bars i { width:.25em; background:${C.INK}; border-radius:1px; display:block; }
    .bat { width:1.8em; height:.85em; border:.1em solid rgba(32,22,51,.5); border-radius:.3em; padding:.1em; margin-left:.4em; }
    .bat i { display:block; height:100%; width:75%; background:${C.INK}; border-radius:.15em; }
    .bar { display:flex; align-items:center; gap:.5em; padding:.55em .9em; background:#F1EEF7; border-bottom:1px solid ${C.LINE}; }
    .bar .d { width:.7em; height:.7em; border-radius:50%; display:block; }
    .tab { margin-left:1.2em; display:flex; align-items:center; gap:.4em; background:#fff; border-radius:.6em; padding:.3em .9em; font-weight:700; font-size:.85em; }
    .tab .av { width:1.2em; height:1.2em; }
  `;
  document.head.appendChild(css);

  /* ---------------- little pieces of UI ---------------- */
  const avatar = (() => {
    const c = CRE.mimo, f = c.face, s = f.size, Lx = f.x - f.gap / 2, Rx = f.x + f.gap / 2;
    return `<svg class="av" viewBox="18 18 164 164"><path d="${c.path}" fill="${c.color}"/><g transform="rotate(${f.rot} ${f.x} ${f.y})"><ellipse cx="${Lx}" cy="${f.y}" rx="${7.5 * s}" ry="${9.5 * s}" fill="${c.eye}"/><ellipse cx="${Rx}" cy="${f.y + s}" rx="${6 * s}" ry="${7.8 * s}" fill="${c.eye}"/></g></svg>`;
  })();
  const ico = (d, col = C.INK, w = 2.4) => `<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const PLUS = ico('<path d="M12 5v14M5 12h14"/>'), MIC = ico('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>', C.INK2, 2.2);
  const UP = ico('<path d="M12 19V5M5 12l7-7 7 7"/>', "#fff", 2.8), BACK = ico('<path d="M15 6l-6 6 6 6"/>'), PEN = ico('<path d="M4 20h4L19 9l-4-4L4 16v4z"/>', C.INK, 2.1);
  const CHECK = ico('<path d="M5 12.5l4.5 4.5L19 7.5"/>', C.INK, 3.4);

  const me = (k, t) => `<div class="it" data-k="${k}"><div class="me b">${t}</div></div>`;
  const ai = (k, h) => `<div class="it" data-k="${k}"><div class="ai b">${avatar}<div class="bub">${h}</div></div></div>`;
  const typing = (k) => ai(k, `<div class="dots"><i></i><i></i><i></i></div>`);
  const status = `<div class="stat"><span>9:41</span><span style="display:flex;align-items:center"><span class="bars"><i style="height:.35em"></i><i style="height:.55em"></i><i style="height:.75em"></i><i style="height:.95em"></i></span><span class="bat"><i></i></span></span></div>`;
  const phoneHdr = `<div class="hdr"><span class="rb">${BACK}</span><span class="pill">${avatar}MIMO</span><span class="rb">${PEN}</span></div>`;
  const composer = (ph, narrow = false, send = false) =>
    `<div class="cmp${narrow ? " narrow" : ""}"><span class="plus">${PLUS}</span><span class="field"><span>${ph}</span><span class="send" style="${send ? "" : "background:" + C.LAV}">${send ? UP : MIC}</span></span></div>`;
  const side = (w, active) =>
    `<div class="side" style="width:${w}"><div class="logo">${avatar}mimo</div><div class="new">+ New chat</div><div class="lab">Today</div>${["Weekend in Lisbon", "A birthday poem for Sam", "Fix my CV", "Sourdough, day three"]
      .map((h, i) => `<div class="hist${i === active ? " on" : ""}">${h}</div>`).join("")}</div>`;

  // The conversation, in order. Each device shows the newest part of it.
  const MSG = {
    m1: () => me("m1", "Plan a weekend in Lisbon for me?"),
    m2: () => ai("m2", "Love that. Food, views or a bit of both?"),
    m3: () => me("m3", "Both. And no early mornings."),
    m4: () => ai("m4", "Deal. Day one starts at 11, with pastries and a view."),
    m5: () => me("m5", "Where should we eat tonight?"),
    m6: (big) =>
      ai("m6", `Three ideas, all walkable:${["A tiny family tasca in Alfama", "Grilled fish down by the river", "A late dinner after sunset at a viewpoint"]
        .map((s, i) => `<div class="li" data-li="${i}"><b>${i + 1}.</b><span>${s}</span></div>`).slice(0, big ? 3 : 3).join("")}`),
    m7: () => me("m7", "Turn it into a checklist?"),
    m8: () =>
      ai("m8", `<div class="card"><h5>Your Lisbon weekend</h5>${["Pastries at 11", "Tram up to the castle", "Sunset at a viewpoint", "Dinner in Alfama"]
        .map((s, i) => `<div class="ck"><span class="box" data-ck="${i}">${CHECK}</span><span>${s}</span></div>`).join("")}</div>`),
  };

  /* ---------------- devices ---------------- */
  const stage = K.stage;
  const layer = (bg) => el("div", "abs", stage, { width: W + "px", height: H + "px", background: bg });
  const bgLav = layer(C.LAV), bgLime = layer(C.LIME), bgWhite = layer("#fff"), bgBlush = layer(BLUSH), bgInk = layer(C.INK), bgWhite2 = layer("#fff");
  const sCap = el("div", "abs", stage), sDev = el("div", "abs", stage), sLock = el("div", "abs", stage);

  const TI = "linear-gradient(135deg,#3a4556 0%,#232b37 38%,#1b222c 62%,#2e3846 100%)";
  const dev = (w, h) => {
    const d = el("div", "dev", sDev, { width: w + "px", height: h + "px" });
    return d;
  };
  const screen = (parent, x, y, w, h, r, fs, html) => {
    const s = el("div", "scr", parent, { left: x + "px", top: y + "px", width: w + "px", height: h + "px", borderRadius: r + "px", fontSize: fs + "px" });
    s.innerHTML = html;
    return s;
  };

  // Laptop: 1200 × 800 (lid 760 + base)
  const lap = { w: 1200, h: 800 };
  lap.el = dev(lap.w, lap.h);
  el("div", "abs", lap.el, { width: "1200px", height: "770px", borderRadius: "36px 36px 10px 10px", background: "linear-gradient(180deg,#3b3f48,#24272e)", boxShadow: "inset 0 0 0 3px #555a65" });
  el("div", "abs", lap.el, { left: "18px", top: "18px", width: "1164px", height: "734px", borderRadius: "22px 22px 4px 4px", background: "#07080b" });
  el("div", "abs", lap.el, { left: "594px", top: "24px", width: "12px", height: "12px", borderRadius: "50%", background: "#1d2130" });
  screen(lap.el, 30, 42, 1140, 698, 8, 21,
    `<div class="bar"><span class="d" style="background:#ff6b6b"></span><span class="d" style="background:#ffd166"></span><span class="d" style="background:#4cd07d"></span><span class="tab">${avatar}MIMO Chat</span></div>
     <div class="row">${side("250px", 0)}<div class="main"><div class="hdr"><span>Weekend in Lisbon</span></div><div class="msgs narrow">${MSG.m1()}${typing("t1")}${MSG.m2()}</div>${composer("Ask MIMO anything…", true, true)}</div></div>`);
  el("div", "abs", lap.el, { left: "-100px", top: "764px", width: "1400px", height: "36px", borderRadius: "4px 4px 40px 40px", background: "linear-gradient(180deg,#5b606b 0%,#3a3e47 40%,#1f2228 100%)" });
  el("div", "abs", lap.el, { left: "520px", top: "764px", width: "160px", height: "12px", borderRadius: "0 0 14px 14px", background: "#2a2d34" });

  // Phone: 430 × 900
  const ph = { w: 430, h: 900 };
  ph.el = dev(ph.w, ph.h);
  el("div", "abs", ph.el, { width: "430px", height: "900px", borderRadius: "74px", background: "linear-gradient(135deg,#e9e3f7,#b9b1cc 45%,#d9d2ea)", boxShadow: "inset 0 0 0 3px rgba(255,255,255,.6)" });
  el("div", "abs", ph.el, { left: "10px", top: "10px", width: "410px", height: "880px", borderRadius: "64px", background: "#07080b" });
  screen(ph.el, 22, 22, 386, 856, 54, 23, `${status}${phoneHdr}<div class="msgs">${MSG.m1()}${MSG.m2()}${MSG.m3()}${typing("t2")}${MSG.m4()}</div>${composer("Message MIMO…")}`);
  el("div", "abs", ph.el, { left: "199px", top: "36px", width: "32px", height: "32px", borderRadius: "50%", background: "#07080b" });
  [[200, 70], [300, 110]].forEach(([y, h]) => el("div", "abs", ph.el, { left: "-5px", top: y + "px", width: "6px", height: h + "px", borderRadius: "4px 0 0 4px", background: "#a9a1bd" }));

  // Foldable: two halves of 440 × 900; the left half swings open around the hinge.
  const fd = { w: 880, h: 900 };
  fd.el = dev(fd.w, fd.h);
  fd.el.style.perspective = "2600px";
  fd.el.style.perspectiveOrigin = "50% 50%";
  const fL = el("div", "abs", fd.el, { width: "440px", height: "900px", transformOrigin: "100% 50%", zIndex: 0 });
  const fR = el("div", "abs", fd.el, { left: "440px", width: "440px", height: "900px", zIndex: 1 });
  const fRf = el("div", "abs", fR, { width: "440px", height: "900px", background: "#20272f", boxShadow: "inset 0 0 0 3px #495467" });
  el("div", "abs", fRf, { left: "10px", top: "10px", width: "420px", height: "880px", borderRadius: "inherit", background: "#05070a" });
  const cover = screen(fR, 22, 22, 396, 856, 50, 23, `${status}${phoneHdr}<div class="msgs">${MSG.m3()}${MSG.m4()}${MSG.m5()}</div>${composer("Message MIMO…")}`);
  el("div", "abs", fR, { left: "204px", top: "34px", width: "30px", height: "30px", borderRadius: "50%", background: "#05070a" });
  // front of the left half: the left part of the big screen while it swings
  const fLf = el("div", "abs", fL, { width: "440px", height: "900px", background: "#20272f", boxShadow: "inset 0 0 0 3px #495467" });
  el("div", "abs", fLf, { left: "10px", top: "10px", width: "430px", height: "880px", borderRadius: "inherit", background: "#05070a" });
  el("div", "abs", fLf, { left: "22px", top: "22px", width: "418px", height: "856px", borderRadius: "50px 0 0 50px", background: "#FBF9FF" });
  // back of the left half: glass, cameras and the mascot
  const fLb = el("div", "abs", fL, { width: "440px", height: "900px", borderRadius: "6px 60px 60px 6px", transform: "scaleX(-1)", transformOrigin: "50% 50%", background: "radial-gradient(140% 100% at 15% 0%,#3a4557 0%,#252d3a 40%,#171c25 100%)", boxShadow: "inset 0 0 0 3px #495467" });
  fLb.innerHTML = `<div style="position:absolute;left:30px;top:40px;width:300px;height:200px;border-radius:70px;background:linear-gradient(170deg,#2a313c,#0b0e12);display:flex;align-items:center;gap:16px;padding:0 18px;box-shadow:inset 0 3px 0 rgba(255,255,255,.14)">
      ${[0, 1].map(() => `<span style="width:116px;height:116px;border-radius:50%;padding:6px;background:linear-gradient(150deg,#8b95a6,#3b4452 35%,#1c222b 60%,#6d7788);box-sizing:border-box;display:block"><span style="display:block;width:100%;height:100%;border-radius:50%;background:radial-gradient(circle at 45% 45%,#24324a,#0d1420 40%,#04060a 75%);box-shadow:inset 0 0 0 10px #030405"></span></span>`).join("")}
      <span style="width:34px;height:34px;border-radius:50%;background:radial-gradient(circle,#fffaf0,#e7dcc0 45%,#a89c80 80%)"></span></div>
    <svg viewBox="0 0 200 200" style="position:absolute;left:150px;top:440px;width:140px;height:140px;opacity:.16"><path d="${CRE.mimo.path}" fill="#fff"/></svg>`;
  // the big inner screen, shown once it's fully open
  const inner = screen(fd.el, 22, 22, 836, 856, 50, 23,
    `${status}<div class="hdr"><span class="rb">${BACK}</span><span class="pill">${avatar}MIMO</span><span class="rb">${PEN}</span></div><div class="msgs narrow">${MSG.m4()}${MSG.m5()}${typing("t3")}${MSG.m6(true)}</div>${composer("Message MIMO…", true)}`);
  inner.style.zIndex = 2;
  const crease = el("div", "abs", fd.el, { left: "425px", top: "22px", width: "30px", height: "856px", zIndex: 3, background: "linear-gradient(90deg,transparent,rgba(32,22,51,.04) 45%,rgba(255,255,255,.3) 50%,rgba(32,22,51,.04) 55%,transparent)" });

  // Tablet: landscape in 16:9, portrait in 9:16
  const tb = V ? { w: 840, h: 1160 } : { w: 1160, h: 840 };
  tb.el = dev(tb.w, tb.h);
  el("div", "abs", tb.el, { width: tb.w + "px", height: tb.h + "px", borderRadius: "64px", background: "linear-gradient(135deg,#eef0f4,#c3c8d2 50%,#e2e5eb)", boxShadow: "inset 0 0 0 3px rgba(255,255,255,.7)" });
  el("div", "abs", tb.el, { left: "10px", top: "10px", width: tb.w - 20 + "px", height: tb.h - 20 + "px", borderRadius: "56px", background: "#07080b" });
  screen(tb.el, 34, 34, tb.w - 68, tb.h - 68, 34, V ? 26 : 23,
    `${status}<div class="row">${V ? "" : side("240px", 0)}<div class="main"><div class="hdr"><span>Weekend in Lisbon</span></div><div class="msgs${V ? "" : " narrow"}">${MSG.m5()}${MSG.m6(false)}${MSG.m7()}${typing("t4")}${MSG.m8()}</div>${composer("Message MIMO…", !V)}</div></div>`);
  el("div", "abs", tb.el, V ? { left: tb.w / 2 - 6 + "px", top: "18px", width: "12px", height: "12px", borderRadius: "50%", background: "#1d2130" } : { left: "18px", top: tb.h / 2 - 6 + "px", width: "12px", height: "12px", borderRadius: "50%", background: "#1d2130" });

  const DEVS = [lap, ph, fd, tb];

  /* ---------------- captions and characters ---------------- */
  const L = V
    ? {
        cap: { y: 190, fs: 130 }, every: { y: 220, fs: 150 },
        lap: { cx: 540, cy: 1060, s: 0.74 }, ph: { cx: 540, cy: 1050, s: 1.18 }, fd: { cx: 540, cy: 1050, s: 1.16 }, tb: { cx: 540, cy: 1070, s: 0.98 },
        mimo: { size: 230 },
        grid: { lap: [540, 820, 0.62], fd: [300, 1380, 0.42], ph: [800, 1380, 0.44], tb: [540, 1380, 0.34] },
        lock: { mimoY: 760, size: 330, wordY: 800, fs: 170, tagY: 1075, tagFs: 66, chipY: 1240, chipFs: 40, rowY: 1640, rowSize: 88, rowDx: 78 },
      }
    : {
        cap: { y: 54, fs: 100 }, every: { y: 120, fs: 130 },
        lap: { cx: 900, cy: 620, s: 0.85 }, ph: { cx: 900, cy: 625, s: 0.86 }, fd: { cx: 900, cy: 625, s: 0.86 }, tb: { cx: 900, cy: 630, s: 0.9 },
        mimo: { size: 250 },
        grid: { lap: [390, 680, 0.42], fd: [905, 690, 0.4], ph: [1290, 690, 0.4], tb: [1640, 690, 0.36] },
        lock: { mimoY: 380, size: 300, wordY: 400, fs: 180, tagY: 630, tagFs: 62, chipY: 770, chipFs: 36, rowY: 1010, rowSize: 92, rowDx: 110 },
      };
  if (V) L.grid = { lap: [540, 800, 0.66], tb: [270, 1390, 0.42], fd: [600, 1440, 0.4], ph: [910, 1440, 0.4] };
  const cap = (words) => Words(sCap, [words], { x: 0, y: L.cap.y, fs: L.cap.fs, align: "center", width: W });
  const caps = [cap(["At", "your", "desk."]), cap(["On", "the", "go."]), cap(["Fold", "it."]), cap(["Unfold", "it."]), cap(["On", "the", "couch."])];
  const every = Words(sCap, V ? [["One", "MIMO."], ["Every", "screen."]] : [["One", "MIMO.", "Every", "screen."]], { x: 0, y: L.every.y, fs: L.every.fs, align: "center", width: W, style: { color: "#fff" } });
  const everySwash = Swash(every.words[3].line, every.words[3]);
  const mimoA = new Creature("mimo", sDev);
  mimoA.el.style.zIndex = 5;

  // lockup
  const mimo5 = new Creature("mimo", sLock);
  const wordmark = Words(sLock, [["m", "i", "m", "o"]], { x: 0, y: 0, fs: L.lock.fs, style: { letterSpacing: "-0.05em" } });
  wordmark.box.querySelectorAll(".line")[0].childNodes.forEach((n) => n.nodeType === 3 && (n.textContent = ""));
  const tagline = Words(sLock, [["Same", "chat,", "every", "screen."]], { x: 0, y: L.lock.tagY, fs: L.lock.tagFs, align: "center", width: W, cls: "body", style: { fontWeight: 700 } });
  const chip = el("div", "abs", sLock, { fontFamily: "Unbounded", fontWeight: 700, fontSize: L.lock.chipFs + "px", color: C.INK, background: C.LIME, borderRadius: "999px", padding: "0.5em 1.1em", whiteSpace: "nowrap", letterSpacing: "-0.01em", transformOrigin: "50% 50%" });
  chip.textContent = "Coming soon";
  const ROW = ["nib", "wedge", "bean", "flick", "drip", "pebble", "moon", "puddle", "lemon", "boot", "peanut", "scoop", "tofu"];
  const row = ROW.map((id, i) => ({ c: new Creature(id, sLock), i }));

  /* ---------------- measure ---------------- */
  const items = [];
  const M = {};
  function measure() {
    sDev.querySelectorAll(".it").forEach((e) => items.push({ e, b: e.querySelector(".b"), k: e.dataset.k, h: e.offsetHeight, lis: [...e.querySelectorAll("[data-li]")], cks: [...e.querySelectorAll("[data-ck]")] }));
    caps.forEach((c) => c.fit(W - 120));
    every.fit(W - 120);
    everySwash.place();
    tagline.fit(W - 120);
    M.chipW = chip.getBoundingClientRect().width;
    const wm = wordmark.box.getBoundingClientRect();
    M.wordW = wm.width; M.wordH = wm.height;
  }

  // when each message appears (history: always there) and when the typing dots go
  const SCHED = {
    m1: T.m1, t1: [T.ty1, T.m2 - 0.05], m2: T.m2, m3: T.m3, t2: [T.ty2, T.m4 - 0.05], m4: T.m4, m5: T.m5,
    t3: [T.ty3, T.m6 - 0.05], m6: T.m6, m7: T.m7, t4: [T.ty4, T.m8 - 0.05], m8: T.m8,
  };
  function setItems(t, root) {
    for (const it of items) {
      if (!root.contains(it.e)) continue;
      const s = SCHED[it.k];
      const [tin, tout] = Array.isArray(s) ? s : [s, null];
      const g = E.outCubic(prog(t, tin, tin + 0.28));
      const c = tout != null ? E.inOutCubic(prog(t, tout, tout + 0.18)) : 0;
      const hh = it.h * g * (1 - c);
      if (hh < 0.5) { it.e.style.display = "none"; continue; }
      it.e.style.display = "";
      it.e.style.height = hh.toFixed(2) + "px";
      const sc = Math.min(popIn(t, tin, 0.4, 2), 1.2) * (1 - c);
      it.b.style.transform = `scale(${sc.toFixed(4)})`;
      if (it.k.startsWith("t")) it.b.querySelectorAll(".dots i").forEach((d, i) => (d.style.transform = `translateY(${(-4 * Math.max(0, Math.sin(t * 9 - i * 0.9))).toFixed(2)}px)`));
      it.lis.forEach((li, i) => { const p = E.outCubic(prog(t, tin + 0.25 + i * 0.25, tin + 0.55 + i * 0.25)); li.style.opacity = p; li.style.transform = `translateX(${(1 - p) * 16}px)`; });
      it.cks.forEach((b, i) => {
        const p = popIn(t, T.tick0 + i * 0.25, 0.35, 2.5);
        b.style.background = p > 0 ? C.LIME : "";
        b.style.borderColor = p > 0 ? C.LIME : "";
        b.firstChild.style.transform = `scale(${Math.min(p, 1.3)})`;
      });
    }
  }

  /* ---------------- render ---------------- */
  const wipe = (layerEl, t, t0, t1) => {
    const p = E.inOutCubic(prog(t, t0, t1));
    show(layerEl, t >= t0);
    layerEl.style.clipPath = `inset(${(100 - 100 * p).toFixed(2)}% 0 0 0)`;
  };
  const place = (d, cx, cy, s, ox = d.w / 2, oy = d.h / 2, rot = 0) => {
    d.el.style.transform = `translate(${(cx - ox * s).toFixed(2)}px,${(cy - oy * s).toFixed(2)}px) rotate(${rot}deg) scale(${s.toFixed(4)})`;
  };
  // Hand-offs: the old device eases up and away while the next one glides in from below, both over TR seconds.
  const enter = (t, tin) => E.outQuint(prog(t, tin + 0.3, tin + 0.3 + TR));
  const exit = (t, tout) => E.inOutCubic(prog(t, tout, tout + TR * 0.85));
  // From the unfolded foldable to the tablet: one grows into the other, in place.
  const morph = (t) => E.inOutCubic(prog(t, T.s3Out, T.s3Out + TR + 0.1));
  const SC = [[lap, L.lap, T.lapIn, T.s1Out], [ph, L.ph, T.s1Out, T.s2Out], [fd, L.fd, T.s2Out, T.s3Out], [tb, L.tb, T.s3Out, T.s4Out]];
  const GK = ["lap", "ph", "fd", "tb"];

  // Mimo's spot next to each device (feet), so it can hop from one to the next.
  const spot = (d, p, extra = 0) => {
    const w = (d === fd ? 880 : d.w) * p.s, h = d.h * p.s;
    return V ? [p.cx + Math.min(w / 2 - 60, 330), Math.min(p.cy + h / 2 + 230, 1860)] : [Math.min(p.cx + w / 2 + 170 + extra, 1790), p.cy + h / 2];
  };

  function render(t) {
    wipe(bgLime, t, T.s1Out, T.s1Out + TR * 0.85);
    wipe(bgWhite, t, T.s2Out, T.s2Out + TR * 0.85);
    wipe(bgBlush, t, T.s3Out + 0.1, T.s3Out + TR + 0.1);
    wipe(bgInk, t, T.s4Out, T.s4Out + 0.6);
    wipe(bgWhite2, t, T.s5Out, T.s5Out + 0.5);
    show(sDev, t < T.mergeEnd);
    show(sCap, t < T.mergeEnd);
    show(sLock, t >= T.s5Out);

    /* captions */
    const capT = [[T.cap1, T.s1Out], [T.cap2, T.s2Out], [T.cap3, T.opened - 0.3], [T.opened, T.s3Out], [T.cap4, T.s4Out]];
    caps.forEach((c, j) => c.words.forEach((w, i) => wordState(w, t, capT[j][0] + i * 0.08, capT[j][1] + i * 0.03)));
    const evT = [T.one, T.one + 0.15, T.every, T.every + 0.15];
    every.words.forEach((w, i) => wordState(w, t, evT[i], T.s5Out + i * 0.03));
    everySwash.set(E.inOutCubic(prog(t, T.every + 0.45, T.every + 0.8)) * (t < T.s5Out + 0.1 ? 1 : 0));

    /* devices, one scene each, then all four together */
    const together = E.inOutCubic(prog(t, T.s4Out, T.s4Out + 0.9));
    const leave = E.inBack(prog(t, T.s5Out, T.s5Out + 0.45), 1.4);
    SC.forEach(([d, p, tin, tout], j) => {
      const g = L.grid[GK[j]];
      let cx = p.cx, cy = p.cy, s = p.s, op = 1;
      if (d !== tb) {
        const a = enter(t, tin), b = d === fd ? 0 : t < T.s4Out ? exit(t, tout) : 0;
        cy += (1 - a) * H * 0.75 - b * H * 0.8;
        s *= lerp(0.92, 1, a) * lerp(1, 0.9, b);
      }
      const mo = morph(t);
      const fdC = [L.fd.cx, L.fd.cy], tbC = [L.tb.cx, L.tb.cy];
      if (d === fd && t >= T.s3Out && t < T.s4Out) {
        cx = lerp(fdC[0], tbC[0], mo); cy = lerp(fdC[1], tbC[1], mo);
        s = lerp(L.fd.s, (tb.w * L.tb.s) / 880, mo);
        op = 1 - prog(mo, 0.5, 0.62);
      }
      if (d === tb && t < T.s4Out) {
        cx = lerp(fdC[0], tbC[0], mo); cy = lerp(fdC[1], tbC[1], mo);
        s = lerp((880 * L.fd.s) / tb.w, L.tb.s, mo);
        op = prog(mo, 0.45, 0.57);
      }
      // after its own scene a device waits off screen, then flies into the line-up
      if (t >= T.s4Out) {
        const from = d === tb ? [p.cx, p.cy] : [g[0], H + d.h * g[2]];
        cx = lerp(from[0], g[0], together); cy = lerp(from[1], g[1], together) + leave * H; s = lerp(d === tb ? p.s : g[2], g[2], together); op = 1;
        cy += Math.sin((t - T.s4Out) * 2.2 + j) * 6 * together;
      }
      const rot = 0;
      const vis = t >= tin && op > 0 && (t < tout + TR + 0.1 || t >= T.s4Out) && leave < 1;
      show(d.el, vis);
      if (!vis) return;
      d.el.style.opacity = op.toFixed(3);
      if (d === fd) {
        const u = t >= T.s4Out ? 1 : E.inOutCubic(prog(t, T.unfold, T.opened));
        const a = -180 * (1 - u);
        fL.style.transform = `rotateY(${a.toFixed(2)}deg)`;
        const backSide = a < -90;
        show(fLb, backSide); show(fLf, !backSide);
        const r = lerp(60, 6, E.outCubic(prog(u, 0, 0.3)));
        fRf.style.borderRadius = `${r}px 60px 60px ${r}px`;
        fLf.style.borderRadius = `60px 6px 6px 60px`;
        cover.style.borderRadius = `${lerp(50, 4, prog(u, 0, 0.3))}px 50px 50px ${lerp(50, 4, prog(u, 0, 0.3))}px`;
        const op = u >= 0.995 ? 1 : 0;
        inner.style.opacity = op; show(inner, op > 0); show(crease, op > 0);
        crease.style.opacity = op;
        place(d, cx, cy, s, lerp(660, 440, u), 450, rot);
        // pause for the tiny "thunk" as it locks open
        if (t >= T.opened && t < T.opened + 0.6) d.el.style.transform += ` scale(${(1 + 0.02 * wob(t, T.opened, 3, 7)).toFixed(4)})`;
      } else place(d, cx, cy, s, d.w / 2, d.h / 2, rot);
      setItems(t, d.el);
    });

    /* Mimo hops along from device to device */
    const spots = SC.map(([d, p]) => spot(d, p, d === fd ? 0 : 0));
    spots[2] = V ? [L.fd.cx + 330, 1870] : [1510, L.fd.cy + 450 * L.fd.s];
    const tr = [T.s1Out, T.s2Out, T.s3Out];
    let k = 0;
    while (k < 3 && t >= tr[k] + 0.15 + TR) k++;
    let [mx, my] = spots[k];
    let st = { dy: 0, sx: 1, sy: 1, air: false };
    if (k < 3 && t >= tr[k]) {
      const u = prog(t, tr[k] + 0.15, tr[k] + 0.15 + TR);
      const [nx, ny] = spots[k + 1];
      mx = lerp(mx, nx, E.inOutCubic(u)); my = lerp(my, ny, E.inOutCubic(u)) - (V && k === 2 ? 50 : 240) * 4 * u * (1 - u);
      st = hop(t, tr[k] + 0.15, 0, 0);
      if (u >= 1) { const j = wob(t, tr[k] + 0.15 + TR); st = { dy: 0, sx: 1 + 0.15 * j, sy: 1 - 0.2 * j, air: false }; }
    } else if (k > 0) { const j = wob(t, tr[k - 1] + 0.15 + TR); st = { dy: 0, sx: 1 + 0.15 * j, sy: 1 - 0.2 * j, air: false }; }
    // replies make Mimo bounce
    st = merge(st, hop(t, T.m2, 0.3, 50), hop(t, T.m4, 0.3, 50), hop(t, T.m6, 0.3, 50), hop(t, T.tick0 + 1.0, 0.34, 70));
    let mood = st.air ? "happy" : "hi";
    if ((t > T.m2 && t < T.m2 + 0.7) || (t > T.m4 && t < T.m4 + 0.7) || (t > T.tick0 && t < T.tick0 + 1.4)) mood = "happy";
    if (t > T.unfold && t < T.opened + 0.4) mood = "surprised";
    const arrive = E.outBack(prog(t, 0.5, 1.0), 1.5);
    // in the line-up Mimo hops away, up and out
    if (t >= T.s4Out) {
      const u = prog(t, T.s4Out, T.s4Out + 0.6);
      mx = lerp(spots[3][0], spots[3][0] + (V ? 0 : 200), u); my = spots[3][1] - 1400 * E.inCubic(u);
    }
    const lk = look(t, [[0.6, V ? 0 : -6, V ? -6 : -2], [T.s1Out, V ? 0 : -6, V ? -6 : -2]]);
    if (arrive <= 0 || t > T.s4Out + 0.6) mimoA.hide();
    else mimoA.set({ x: mx, y: my + (1 - arrive) * 400, size: L.mimo.size, ...st, mood, lx: lk[0], ly: lk[1], blink: idleBlink(t, 7) });

    /* lockup */
    if (t >= T.s5Out) {
      const lc = L.lock;
      const fall = E.inCubic(prog(t, T.s5Out + 0.1, T.mergeEnd));
      let x = W / 2, y = lerp(-lc.size * 0.3, lc.mimoY + 80, fall), size = lc.size * 1.2;
      let st2 = { dy: 0, sx: 1, sy: 1 };
      let md = "surprised";
      const gap = lc.size * 0.05, total = lc.size * 0.7 + gap + M.wordW;
      if (t >= T.mergeEnd) {
        const w = wob(t, T.mergeEnd, 3, 5);
        st2 = { dy: 0, sx: 1 + 0.22 * w, sy: 1 - 0.26 * w };
        const p = E.inOutCubic(prog(t, T.word - 0.2, T.word + 0.35));
        x = lerp(W / 2, W / 2 - total / 2 + lc.size * 0.35, p);
        y = lerp(lc.mimoY + 80, lc.wordY + M.wordH * 0.32, p);
        size = lerp(lc.size * 1.2, lc.size, p);
        st2 = merge(st2, hop(t, T.finalHop, 0.4, lc.size * 0.3));
        md = t < T.mergeEnd + 0.35 || st2.air || (t >= T.finalHop && t < T.finalHop + 0.6) ? "happy" : "hi";
        if (t >= T.wink && t < T.wink + 0.55) md = "wink";
      }
      const l = look(t, [[T.word + 0.1, 5, 1], [T.tagline, 2, 5], [T.chip + 0.2, 0, 5], [T.finalHop + 0.6, 0, 0]]);
      if (t >= T.s5Out + 0.1) mimo5.set({ x, y, size, ...st2, mood: md, lx: l[0], ly: l[1], blink: blinkAt(t, T.mergeEnd + 1.6) + blinkAt(t, T.end - 0.4) });
      else mimo5.hide();
      wordmark.box.style.left = W / 2 - total / 2 + lc.size * 0.7 + gap + "px";
      wordmark.box.style.top = lc.wordY - M.wordH * 0.5 + "px";
      wordmark.words.forEach((w, i) => wordState(w, t, T.word + i * 0.08, null, 0.5));
      tagline.words.forEach((w, i) => wordState(w, t, T.tagline + i * 0.06, null));
      const cs = popIn(t, T.chip, 0.45, 2);
      show(chip, cs > 0.01);
      chip.style.transform = `translate(${W / 2 - M.chipW / 2}px,${lc.chipY}px) scale(${cs})`;
      row.forEach((r) => {
        const s = popIn(t, T.fam + r.i * 0.03, 0.4, 2.4);
        if (s <= 0.001) return r.c.hide();
        const s3 = hop(t, T.finalHop + Math.abs(r.i - 6) * 0.04, 0.34, lc.rowSize * 0.3);
        r.c.set({ x: W / 2 + (r.i - 6) * lc.rowDx, y: lc.rowY, size: lc.rowSize, scale: s, ...s3, mood: s3.air ? "happy" : "hi", blink: idleBlink(t, r.i + 20), lx: (6 - r.i) * 0.5, ly: -3 });
      });
    }
  }

  K.start(render, measure);
})();
