/* "Meet MIMO." A 73 s brand introduction that walks through everything on the website, all of it there from day one.
 * Voice and MIMO Business are labelled
 * "Coming soon"; MIMO Developers is labelled as on the roadmap. No URL; it ends on "Launching in 2027".
 *
 *  0.0–3.75   White. Mimo peeks up: "Hi." / "I'm MIMO."
 *  3.75–8.75  Lime. "A sharp mind" / "with a soft side." The family pops in.
 *  8.75–16.0  Lavender. "Ask anything." A phone: explain, write, plan.
 * 16.0–30.5   White. Feature montage, one phone screen each: memory, personalities, web search and research,
 *             voice, images, files, coding and websites.
 * 30.5–35.0   Ink. "MIMO Agents." Multi-step workflows; six agents.
 * 35.0–39.75  Lavender. "Honest about what it can't do." "And it asks before it acts."
 * 39.75–43.25 White. "On every screen."
 * 43.25–47.25 Ink. "MIMO Labs." Four experiments.
 * 47.25–51.25 Lime. "Free to start." "No credit card needed" and Free / Plus / Pro.
 * 51.25–55.5  Ink. "MIMO Business." (coming soon) Eight team features.
 * 55.5–62.0   Lavender. "MIMO Developers." (on the roadmap) Seven platform sections, then three developer plans.
 * 62.0–66.25  Ink. "Your data stays yours." The privacy commitments.
 * 66.25–72.75 Lockup: Mimo, the wordmark, "Meet your new favourite AI.", "Launching in 2027" and the family.
 *
 * Music markers (dive, irisEnd, chatOut, freeOut, mergeEnd, finalHop) are read by audio.py. */
(function () {
  const K = window.KIT;
  const { W, H, V, E, C, CRE, el, show, prog, lerp, wob, hop, merge, blinkAt, idleBlink, look, popIn, wordState, Words, Swash, Creature } = K;

  /* ---------------- timeline (120 BPM) ---------------- */
  const F0 = 16.5, FD = 2.0, NF = 7;
  const T = {
    end: 72.75,
    peek: 0.3, hi: 1.0, im: 1.5, wave: 2.25, s1Out: 3.75,
    sharp: 4.25, soft: 4.75, fam: 5.75, famHop1: 7.0, famHop2: 7.5, s2Out: 8.75,
    ask: 9.25, q1: 9.75, a1: 10.5, q2: 11.75, a2: 12.5, q3: 13.75, a3: 14.5, s3Out: 16.0,
    s4Out: F0 + NF * FD,
    soon: 31.0, agents: 31.1, ag0: 31.7, s5Out: 35.0,
    honest: 35.5, card: 36.75, asks: 37.25, tap: 37.85, booked: 38.45, s6Out: 39.75,
    every: 40.25, dev0: 40.6, s7Out: 43.25,
    labs: 43.75, labsSub: 44.2, lab0: 44.6, s8Out: 47.25,
    free: 47.75, nocard: 48.4, plans: 48.9, freeHop: 49.6, s9Out: 51.25,
    bizSoon: 51.6, biz: 51.75, bizSub: 52.15, biz0: 52.5, s10Out: 55.5,
    devSoon: 55.9, dev: 56.0, devSub: 56.4, sec0: 56.8, secOut: 59.0, dp0: 59.3, s11Out: 62.0,
    priv: 62.5, privSub: 63.1, pc0: 63.5, s12Out: 66.25,
    word: 67.25, tagline: 67.75, chip: 68.5, row: 68.75, finalHop: 69.5, wink: 70.5,
  };
  for (let i = 0; i < NF; i++) Object.assign(T, { ["f" + i]: F0 + i * FD, ["f" + i + "q"]: F0 + i * FD + 0.3, ["f" + i + "a"]: F0 + i * FD + 0.8 });
  Object.assign(T, { dive: 8.75, irisEnd: 8.75, chatOut: 16.0, freeOut: T.s11Out, mergeEnd: T.s12Out + 0.5 });

  const CUES = [];
  const cue = (t, sfx, o = {}) => CUES.push({ t: +t.toFixed(4), sfx, ...o });
  cue(T.peek, "swish", { dur: 0.3 });
  cue(T.hi, "word", { note: 0 }); cue(T.im, "word", { note: 7 }); cue(T.wave, "boing", { note: 7 });
  cue(T.s1Out, "whoosh", { dur: 0.5, dir: "up" });
  cue(T.sharp, "word", { note: 0 }); cue(T.soft, "word", { note: 4 }); cue(T.soft + 0.55, "swish", { dur: 0.35 });
  for (let i = 0; i < 13; i++) cue(T.fam + i * 0.06, "blip", { gain: 0.3, pan: i / 6 - 1, note: i });
  [T.famHop1, T.famHop2].forEach((t) => cue(t, "boing", { note: 5, gain: 0.5 }));
  cue(T.s2Out, "whoosh", { dur: 0.5, dir: "up" });
  cue(T.ask, "word", { note: 7 });
  [T.q1, T.q2, T.q3].forEach((t) => cue(t, "send", { gain: 0.8 }));
  [T.a1, T.a2, T.a3].forEach((t, i) => { cue(t, "pop", { note: [7, 9, 12][i] }); cue(t + 0.05, "word", { note: [0, 4, 7][i], gain: 0.5 }); });
  cue(T.s3Out, "whoosh", { dur: 0.5, dir: "up" });
  for (let i = 0; i < NF; i++) {
    const t = T["f" + i];
    cue(t - 0.05, "swish", { dur: 0.3, gain: 0.6 });
    cue(t + 0.1, "word", { note: [0, 4, 7, 9, 12, 7, 4][i], gain: 0.6 });
    cue(T["f" + i + "q"], "send", { gain: 0.6 });
    cue(T["f" + i + "a"], "pop", { note: [7, 9, 12, 9, 7, 12, 14][i], gain: 0.7 });
  }
  cue(T.s4Out, "whoosh", { dur: 0.5, dir: "up" });
  cue(T.soon, "pop", { note: 12, gain: 0.6 }); cue(T.agents, "word", { note: 12 });
  for (let i = 0; i < 6; i++) cue(T.ag0 + i * 0.1, "pop", { note: [0, 4, 7, 9, 12, 16][i], gain: 0.5, pan: i / 2.5 - 1 });
  cue(T.s5Out, "whoosh", { dur: 0.5, dir: "up" });
  cue(T.honest, "word", { note: 0 });
  cue(T.card, "pop", { note: 12 }); cue(T.asks, "word", { note: 7 });
  cue(T.tap, "thump", { gain: 0.6 }); cue(T.booked, "check", { note: 12 });
  cue(T.s6Out, "whoosh", { dur: 0.5, dir: "up" });
  cue(T.every, "word", { note: 4 });
  [0, 1, 2].forEach((i) => cue(T.dev0 + i * 0.3, "pop", { note: [0, 4, 7][i], pan: i - 1 }));
  cue(T.s7Out, "whoosh", { dur: 0.5, dir: "up" });
  cue(T.labs, "word", { note: 7 }); cue(T.labsSub, "word", { note: 4, gain: 0.5 });
  for (let i = 0; i < 4; i++) cue(T.lab0 + i * 0.15, "pop", { note: [0, 4, 7, 12][i], gain: 0.55, pan: i / 1.5 - 1 });
  cue(T.s8Out, "whoosh", { dur: 0.5, dir: "up" });
  cue(T.free, "impact", { gain: 0.6 }); cue(T.free, "word", { note: 12 });
  cue(T.nocard, "pop", { note: 12, gain: 0.6 });
  for (let i = 0; i < 3; i++) cue(T.plans + i * 0.15, "tick", { note: [0, 4, 7][i] });
  cue(T.freeHop, "boing", { note: 9 });
  cue(T.s9Out, "whoosh", { dur: 0.5, dir: "up" });
  cue(T.bizSoon, "pop", { note: 12, gain: 0.5 }); cue(T.biz, "word", { note: 4 }); cue(T.bizSub, "word", { note: 7, gain: 0.5 });
  for (let i = 0; i < 8; i++) cue(T.biz0 + i * 0.09, "blip", { note: i * 2, gain: 0.4, pan: (i % 4) / 1.5 - 1 });
  cue(T.s10Out, "whoosh", { dur: 0.5, dir: "up" });
  cue(T.devSoon, "pop", { note: 12, gain: 0.5 }); cue(T.dev, "word", { note: 7 }); cue(T.devSub, "word", { note: 4, gain: 0.5 });
  for (let i = 0; i < 7; i++) cue(T.sec0 + i * 0.08, "key", { seed: 40 + i, gain: 1.1 });
  cue(T.secOut, "swish", { dur: 0.3 });
  for (let i = 0; i < 3; i++) cue(T.dp0 + i * 0.15, "pop", { note: [0, 4, 7][i], gain: 0.6, pan: i - 1 });
  cue(T.s11Out, "riser", { dur: T.mergeEnd - T.s11Out });
  cue(T.priv, "word", { note: 0 }); cue(T.privSub, "word", { note: 7, gain: 0.5 });
  for (let i = 0; i < 4; i++) cue(T.pc0 + i * 0.15, "check", { note: [0, 4, 7, 12][i], gain: 0.6 });
  cue(T.mergeEnd, "impact");
  for (let i = 0; i < 4; i++) cue(T.word + i * 0.08, "key", { seed: 130 + i, gain: 1.4 });
  cue(T.tagline, "word", { note: 4, gain: 0.5 });
  cue(T.chip, "pop", { note: 12, gain: 0.6 });
  for (let i = 0; i < 13; i++) cue(T.row + i * 0.03, "blip", { gain: 0.22, pan: i / 6 - 1, note: i });
  cue(T.finalHop + 0.4, "chime");
  cue(T.wink, "blip", { gain: 0.6 });
  window.TIMELINE = { T };
  window.CUES = CUES;
  window.VO = [];

  /* ---------------- styles for the little screens ---------------- */
  const css = document.createElement("style");
  css.textContent = `
    .dev { position:absolute; left:0; top:0; transform-origin:0 0; }
    .scr { position:absolute; overflow:hidden; font-family:Figtree,sans-serif; color:${C.INK}; background:#FBF9FF; display:flex; flex-direction:column; line-height:1.35; font-weight:500; }
    .hdr { display:flex; align-items:center; justify-content:center; padding:.9em 1.1em .5em; }
    .pill { display:flex; align-items:center; gap:.4em; background:#fff; border-radius:999px; padding:.3em .9em .3em .3em; font:700 .9em Unbounded,sans-serif; box-shadow:0 .3em 1em -.6em rgba(32,22,51,.45); }
    .pill .av { width:1.6em; height:1.6em; }
    .msgs { flex:1; min-height:0; display:flex; flex-direction:column; justify-content:flex-end; padding:0 1em .6em; overflow:hidden; }
    .it { padding-top:.65em; flex-shrink:0; }
    .me { margin-left:auto; width:fit-content; max-width:80%; background:${C.INK}; color:#fff; border-radius:1.2em 1.2em .35em 1.2em; padding:.6em .95em; transform-origin:100% 100%; }
    .ai { display:flex; align-items:flex-end; gap:.45em; transform-origin:0 100%; }
    .ai .av { width:1.9em; height:1.9em; flex-shrink:0; }
    .bub { background:#fff; border-radius:1.2em 1.2em 1.2em .35em; padding:.65em .95em; max-width:84%; box-shadow:0 .4em 1.2em -.7em rgba(32,22,51,.35); }
    .quote { color:${C.INK2}; font-style:italic; }
    .plan div { padding:.15em 0; } .plan b { color:${C.PD}; display:inline-block; width:3.2em; }
    .cmp { display:flex; align-items:center; gap:.5em; padding:.4em 1em 1.1em; }
    .plus { width:2.4em; height:2.4em; border-radius:50%; background:#fff; display:grid; place-items:center; box-shadow:0 .3em 1em -.6em rgba(32,22,51,.45); flex-shrink:0; font-weight:700; }
    .field { flex:1; height:2.4em; line-height:2.4em; border-radius:999px; background:#fff; border:1px solid ${C.LINE}; padding:0 1em; color:${C.INK3}; white-space:nowrap; overflow:hidden; }
    .stat { display:flex; justify-content:space-between; padding:.8em 1.5em 0; font-weight:700; font-size:.8em; }
    .ask { font-family:Figtree,sans-serif; color:${C.INK}; background:#fff; border-radius:44px; padding:34px 38px; box-shadow:0 30px 60px -30px rgba(0,0,0,.6); }
    .ask .who { display:flex; align-items:center; gap:14px; font:700 26px Unbounded,sans-serif; margin-bottom:16px; }
    .ask .who .av { width:54px; height:54px; }
    .ask p { margin:0 0 24px; font-size:34px; font-weight:600; line-height:1.3; }
    .ask .btns { display:flex; gap:14px; }
    .ask .btn { border-radius:999px; padding:14px 30px; font-weight:700; font-size:28px; border:2px solid ${C.LINE}; color:${C.INK2}; white-space:nowrap; }
    .ask .btn.go { background:${C.INK}; color:#fff; border-color:${C.INK}; }
    .ask .done { display:none; align-items:center; gap:12px; width:fit-content; border-radius:999px; padding:14px 30px 14px 16px; background:${C.LIME}; color:${C.INK}; font-weight:800; font-size:28px; white-space:nowrap; transform-origin:0 50%; }
    .ask .done i { display:grid; place-items:center; width:38px; height:38px; border-radius:50%; background:${C.INK}; color:${C.LIME}; font-style:normal; font-size:22px; }
    .mini { position:absolute; display:flex; flex-direction:column; justify-content:flex-end; gap:10px; padding:18px; background:#FBF9FF; overflow:hidden; }
    .mini i { display:block; height:22px; border-radius:11px; }
    .sys { font-size:.74em; font-weight:700; color:${C.PD}; background:#ECE4FF; border-radius:999px; padding:.35em .9em; margin:.4em auto 0; width:fit-content; }
    .tag { display:inline-block; font-size:.78em; font-weight:700; color:${C.PD}; background:#F1ECFF; border-radius:999px; padding:.25em .7em; margin-bottom:.45em; }
    .src { display:flex; gap:.35em; margin-top:.55em; flex-wrap:wrap; }
    .src span { font-size:.72em; font-weight:700; background:#F4F2F8; border-radius:999px; padding:.3em .7em; display:flex; align-items:center; gap:.35em; }
    .src i { width:.65em; height:.65em; border-radius:50%; display:inline-block; }
    .pers { display:flex; justify-content:space-between; padding:.2em .9em .1em; }
    .pers div { display:flex; flex-direction:column; align-items:center; gap:.15em; font-size:.7em; font-weight:700; width:4.6em; padding:.4em 0; border-radius:1.2em; }
    .pers div.on { background:#fff; box-shadow:0 .4em 1.2em -.6em rgba(32,22,51,.45); color:${C.PD}; }
    .pers .av { width:3.1em; height:3.1em; }
    .voice { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:1.1em; }
    .voice .halo { width:10em; height:10em; border-radius:50%; background:#ECE4FF; display:grid; place-items:center; }
    .voice .halo .av { width:7em; height:7em; }
    .wave { display:flex; align-items:center; gap:.24em; height:4.2em; }
    .wave i { width:.34em; border-radius:.2em; background:#8055E8; display:block; }
    .vlabel { font-weight:700; color:${C.INK3}; font-size:.85em; }
    .calls { display:flex; justify-content:center; gap:2.2em; padding:.6em 0 1.6em; }
    .calls span { width:3.2em; height:3.2em; border-radius:50%; display:grid; place-items:center; background:#fff; box-shadow:0 .3em 1em -.6em rgba(32,22,51,.45); font-weight:800; }
    .calls .end { background:#FF4D4D; color:#fff; }
    .img { width:13em; height:10.5em; border-radius:.9em; position:relative; overflow:hidden; background:linear-gradient(180deg,#2b2160 0%,#6b46a8 42%,#ff9a6b 78%,#ffc98f 100%); margin-bottom:.5em; }
    .img b { position:absolute; display:block; }
    .file { display:flex; align-items:center; gap:.6em; background:rgba(255,255,255,.13); border-radius:.8em; padding:.5em .6em; margin-bottom:.55em; }
    .pdf { background:#FF4D4D; color:#fff; font-weight:800; font-size:.68em; border-radius:.4em; padding:.7em .45em; }
    .file small { display:block; opacity:.7; font-size:.8em; }
    .list div { padding:.12em 0; } .list div:before { content:"•"; color:${C.PD}; margin-right:.45em; font-weight:800; }
    .ai .bub { min-width:0; } .code { overflow:hidden; } .code { background:#201633; color:#e9e4ff; font:600 .62em/1.55 ui-monospace,Menlo,monospace; border-radius:.8em; padding:.7em .85em; white-space:pre; margin-bottom:.55em; }
    .code .k { color:#C6FF00; } .code .s { color:#FFC531; } .code .c { color:#A78BFA; }
    .site { border-radius:.8em; overflow:hidden; border:1px solid ${C.LINE}; background:#fff; }
    .site .bar { height:1.3em; background:#F4F2F8; display:flex; gap:.3em; align-items:center; padding:0 .55em; }
    .site .bar i { width:.45em; height:.45em; border-radius:50%; background:#d7d2e3; display:block; }
    .site .hero { background:#FFEDE3; padding:.8em .9em; }
    .site h4 { margin:0; font:800 1em Unbounded,sans-serif; color:#B26B3F; }
    .site p { margin:.2em 0 .6em; font-size:.8em; }
    .site .ob { display:inline-block; background:#201633; color:#fff; border-radius:999px; padding:.3em .85em; font-size:.75em; font-weight:700; }
    .eyb { display:flex; gap:.4em; font-family:Unbounded,sans-serif; font-weight:700; white-space:nowrap; transform-origin:0 50%; }
    .eyb span { color:#fff; background:#8055E8; border-radius:999px; padding:.45em 1em; }
    .eyb .soon { color:${C.INK}; background:${C.LIME}; }
    .tile { position:absolute; box-sizing:border-box; background:#fff; color:${C.INK}; display:flex; flex-direction:column; justify-content:center; gap:10px; box-shadow:0 24px 50px -30px rgba(32,22,51,.45); transform-origin:50% 50%; }
    .tile .ic { display:grid; place-items:center; border-radius:16px; background:${C.LAV2}; color:${C.PD}; font:800 24px ui-monospace,Menlo,monospace; letter-spacing:-.05em; }
    .tile b { font-family:Unbounded,sans-serif; font-weight:700; line-height:1.15; }
    .tile small { font-family:Figtree,sans-serif; font-weight:600; color:${C.INK2}; line-height:1.3; }
    .dots { display:flex; gap:12px; }
    .dots i { display:block; height:14px; width:14px; border-radius:7px; background:#E2DAF5; }
    .card2 { position:absolute; display:flex; align-items:center; box-sizing:border-box; background:rgba(255,255,255,.08); color:#fff; font-family:Unbounded,sans-serif; font-weight:700; line-height:1.2; transform-origin:50% 50%; }
    .card2 .av { flex-shrink:0; }
    .ck { flex-shrink:0; border-radius:50%; background:${C.LIME}; color:${C.INK}; display:grid; place-items:center; font-family:Figtree,sans-serif; font-weight:800; }
    .tier { position:absolute; font-family:Unbounded,sans-serif; font-weight:700; border-radius:999px; padding:.45em 1.1em; white-space:nowrap; background:#fff; color:${C.INK}; transform-origin:50% 50%; }
  `;
  document.head.appendChild(css);
  const avatar = (id = "mimo") => {
    const c = CRE[id], f = c.face, s = f.size, Lx = f.x - f.gap / 2, Rx = f.x + f.gap / 2;
    return `<svg class="av" viewBox="18 18 164 164"><path d="${c.path}" fill="${c.color}"/><g transform="rotate(${f.rot} ${f.x} ${f.y})"><ellipse cx="${Lx}" cy="${f.y}" rx="${7.5 * s}" ry="${9.5 * s}" fill="${c.eye}"/><ellipse cx="${Rx}" cy="${f.y + s}" rx="${6 * s}" ry="${7.8 * s}" fill="${c.eye}"/></g></svg>`;
  };

  /* ---------------- layout ---------------- */
  const L = V
    ? {
        hi: { y: 560, fs: 200 }, mimo1: { x: 540, y: 1620, size: 520 },
        sharp: { y: 420, fs: 140 }, fam: { y: 1300, size: 150, dx: 138, perRow: 7, dy: 260 },
        ask: { y: 170, fs: 120 }, ews: { y: 1700, fs: 64 }, phone: { cx: 540, cy: 980, s: 1.2 },
        mont: { eyeX: 540, eyeY: 120, eyeFs: 36, capY: 215, capFs: 104, cx: 540, cy: 1170, s: 1.3, dotsY: 1820 },
        soon: { y: 280, fs: 44 }, agents: { y: 420, fs: 140 }, grid: { cols: 2, x0: 290, dx: 500, y0: 960, dy: 330, size: 170 },
        honest: { y: 300, fs: 110 }, card: { x: 90, y: 860, w: 900 }, asks: { y: 1520, fs: 58 },
        every: { y: 300, fs: 130 },
        labs: { y: 230, fs: 150, subY: 470, subFs: 54 }, lab: { w: 900, h: 220, x: 90, y0: 680, dy: 260, fs: 44, av: 140, dir: "row" },
        free: { y: 430, fs: 230 }, nocard: { y: 1010, fs: 46 }, tiers: { y: 1190, fs: 52 }, mimo6: { x: 540, y: 1690, size: 360 },
        bizSoon: { y: 90, fs: 40 }, biz: { y: 200, fs: 150, subY: 610, subFs: 54, lines: 2 },
        devSoon: { y: 90, fs: 40 }, dev: { y: 200, fs: 140, subY: 600, subFs: 54, lines: 2 },
        sec: { cols: 2, w: 470, h: 200, x0: 285, dx: 510, y0: 760, dy: 230, name: 30, sub: 23, ic: 58 },
        dp: { w: 900, h: 250, x: 90, y0: 780, dy: 290, horiz: false, name: 44, sub: 32 },
        priv: { y: 300, fs: 160, subY: 720, subFs: 50, lines: 2 }, pc: { cols: 1, w: 900, h: 165, x0: 540, dx: 0, y0: 880, dy: 195, fs: 40, ck: 60 }, bz: { cols: 2, w: 470, h: 190, x0: 285, dx: 510, y0: 840, dy: 225, fs: 33, ck: 52 },
        lock: { mimoY: 760, size: 330, wordY: 800, fs: 170, tagY: 1075, tagFs: 60, chipY: 1240, chipFs: 42, rowY: 1640, rowSize: 88, rowDx: 78 },
      }
    : {
        hi: { y: 170, fs: 210 }, mimo1: { x: 960, y: 1130, size: 470 },
        sharp: { y: 200, fs: 170 }, fam: { y: 930, size: 120, dx: 118, perRow: 14, dy: 0 },
        ask: { y: 300, fs: 130, x: 1000 }, ews: { y: 520, fs: 62, x: 1000 }, phone: { cx: 620, cy: 545, s: 1.0 },
        mont: { eyeX: 1000, eyeY: 300, eyeFs: 32, capY: 385, capFs: 110, cx: 620, cy: 545, s: 1.0, dotsY: 720 },
        soon: { y: 70, fs: 40 }, agents: { y: 190, fs: 130 }, grid: { cols: 3, x0: 460, dx: 500, y0: 620, dy: 300, size: 150 },
        honest: { y: 120, fs: 110 }, card: { x: 460, y: 470, w: 1000 }, asks: { y: 930, fs: 54 },
        every: { y: 110, fs: 130 },
        labs: { y: 120, fs: 140, subY: 340, subFs: 48 }, lab: { w: 390, h: 400, x0: 330, dx: 420, y: 480, fs: 34, av: 160, dir: "column" },
        free: { y: 150, fs: 250 }, nocard: { y: 490, fs: 44 }, tiers: { y: 620, fs: 46 }, mimo6: { x: 960, y: 1050, size: 250 },
        bizSoon: { y: 50, fs: 34 }, biz: { y: 140, fs: 130, subY: 320, subFs: 46, lines: 1 }, bz: { cols: 4, w: 400, h: 190, x0: 330, dx: 420, y0: 470, dy: 220, fs: 30, ck: 48 },
        devSoon: { y: 50, fs: 34 }, dev: { y: 140, fs: 125, subY: 320, subFs: 46, lines: 1 },
        sec: { cols: 4, w: 400, h: 210, x0: 330, dx: 420, y0: 440, dy: 240, name: 27, sub: 21, ic: 54 },
        dp: { w: 520, h: 340, x0: 400, dx: 560, y: 470, horiz: true, name: 38, sub: 27 },
        priv: { y: 130, fs: 130, subY: 330, subFs: 48, lines: 1 }, pc: { cols: 2, w: 780, h: 170, x0: 545, dx: 830, y0: 500, dy: 200, fs: 36, ck: 56 },
        lock: { mimoY: 380, size: 300, wordY: 400, fs: 180, tagY: 630, tagFs: 56, chipY: 770, chipFs: 38, rowY: 1010, rowSize: 92, rowDx: 110 },
      };

  /* ---------------- build ---------------- */
  const stage = K.stage;
  const layer = (bg) => el("div", "abs", stage, { width: W + "px", height: H + "px", background: bg });
  layer("#fff");
  const BGS = [C.LIME, C.LAV, "#fff", C.INK, C.LAV, "#fff", C.INK, C.LIME, C.INK, C.LAV, C.INK, "#fff"].map(layer);
  const sc = Array.from({ length: 13 }, () => el("div", "abs", stage));
  const LOCK = 12;
  const limeChip = (parent, text, fs) => {
    const d = el("div", "abs", parent, { fontFamily: "Unbounded", fontWeight: 700, fontSize: fs + "px", color: C.INK, background: C.LIME, borderRadius: "999px", padding: "0.4em 1em", whiteSpace: "nowrap", letterSpacing: "0.04em", textTransform: "uppercase", transformOrigin: "50% 50%" });
    d.textContent = text;
    return d;
  };

  const phone = (parent) => {
    const d = el("div", "dev", parent, { width: "430px", height: "900px" });
    el("div", "abs", d, { width: "430px", height: "900px", borderRadius: "74px", background: "linear-gradient(135deg,#3a4556,#232b37 38%,#1b222c 62%,#2e3846)", boxShadow: "inset 0 0 0 3px #495467, 0 40px 80px -40px rgba(32,22,51,.6)" });
    el("div", "abs", d, { left: "10px", top: "10px", width: "410px", height: "880px", borderRadius: "64px", background: "#05070a" });
    const hold = el("div", "abs", d, { left: "22px", top: "22px", width: "386px", height: "856px", borderRadius: "54px", overflow: "hidden", fontSize: "22px" });
    return { el: d, hold, w: 430, h: 900, notch: () => el("div", "abs", d, { left: "199px", top: "36px", width: "32px", height: "32px", borderRadius: "50%", background: "#05070a" }) };
  };
  const pane = (hold) => el("div", "scr", hold, { left: 0, top: 0, width: "100%", height: "100%" });
  const top = (id = "mimo", name = "MIMO") => `<div class="stat"><span>9:41</span><span>●●●● ▮</span></div><div class="hdr"><span class="pill">${avatar(id)}${name}</span></div>`;
  const cmp = `<div class="cmp"><span class="plus">+</span><span class="field">Message MIMO…</span></div>`;
  const me = (k, html) => `<div class="it" data-k="${k}"><div class="me b">${html}</div></div>`;
  const ai = (k, html, id = "mimo") => `<div class="it" data-k="${k}"><div class="ai b">${avatar(id)}<div class="bub">${html}</div></div></div>`;
  const placeAt = (d, cx, cy, s) => (d.el.style.transform = `translate(${(cx - (d.w / 2) * s).toFixed(2)}px,${(cy - (d.h / 2) * s).toFixed(2)}px) scale(${s})`);

  // 1 · hi
  const hi = Words(sc[0], [["Hi."], ["I'm", "MIMO."]], { x: 0, y: L.hi.y, fs: L.hi.fs, align: "center", width: W });
  const mimo1 = new Creature("mimo", sc[0]);

  // 2 · a sharp mind with a soft side
  const sharp = Words(sc[1], [["A", "sharp", "mind"], ["with", "a", "soft", "side."]], { x: 0, y: L.sharp.y, fs: L.sharp.fs, align: "center", width: W });
  const softSwash = Swash(sharp.words[5].line, sharp.words[5], "#fff");
  const FAM = ["nib", "drip", "bean", "flick", "pebble", "moon", "mimo", "puddle", "boot", "peanut", "scoop", "tofu", "lemon"];
  const fam = FAM.map((id, i) => ({ c: new Creature(id, sc[1]), i }));

  // 3 · ask anything
  const ask = Words(sc[2], [["Ask", "anything."]], { x: V ? 0 : L.ask.x, y: L.ask.y, fs: L.ask.fs, align: V ? "center" : "left", width: V ? W : undefined });
  const ews = Words(sc[2], [["Explain.", "Write.", "Plan."]], { x: V ? 0 : L.ews.x, y: L.ews.y, fs: L.ews.fs, align: V ? "center" : "left", width: V ? W : undefined, cls: "body", style: { fontWeight: 800, color: C.PD } });
  const ph = phone(sc[2]);
  const phs = pane(ph.hold);
  const Q = [
    ["q1", "Explain black holes like I'm ten", "a1", "Picture a cosmic drain so strong that even light can't climb back out."],
    ["q2", "Make this text to Sam sound friendlier", "a2", `<span class="quote">“Hi Sam! So lovely to hear from you. Thursday works great for me.”</span>`],
    ["q3", "Plan a lazy Sunday in Lisbon", "a3", `<div class="plan"><div><b>11:00</b>Pastries and coffee</div><div><b>13:00</b>Old tram up the hill</div><div><b>19:00</b>Sunset at a viewpoint</div></div>`],
  ];
  phs.innerHTML = `${top()}<div class="msgs">${Q.map(([qk, q, ak, a]) => me(qk, q) + ai(ak, a)).join("")}</div>${cmp}`;
  ph.notch();

  // 4 · feature montage
  const ph2 = phone(sc[3]);
  const FEAT = [
    {
      eye: "Memory", cap: [["It", "remembers"], ["what", "matters."]],
      html: (k) => `${top()}<div class="msgs"><div class="sys">Memory is on</div>${me(k + "q", "Any dinner ideas for tonight?")}${ai(k + "a", `<span class="tag">✓ Remembered: you're vegetarian</span><br>How about a creamy mushroom risotto? It's ready in about 30 minutes.`)}</div>${cmp}`,
    },
    {
      eye: "Personalities", cap: [["A", "personality"], ["for", "every", "mood."]],
      html: (k) => `${top("flick", "Flick")}<div class="pers">${[["mimo", "Mimo"], ["flick", "Flick"], ["moon", "Moon"], ["boot", "Boot"], ["nib", "Nib"]].map(([id, n]) => `<div>${avatar(id)}${n}</div>`).join("")}</div><div class="msgs">${me(k + "q", "Write a birthday card for my gran")}${ai(k + "a", "Roses are red, your tea's always hot. Happy birthday, Gran, we love you a lot!", "flick")}</div>${cmp}`,
    },
    {
      eye: "Web search & research", cap: [["Searches", "the", "web,"], ["shows", "its", "sources."]],
      html: (k) => `${top()}<div class="msgs">${me(k + "q", "Which e-bike suits a hilly commute?")}${ai(k + "a", `<span class="tag">✓ Searched the web</span><br>Look for a mid-drive motor, a big battery and hydraulic brakes. Here's a shortlist with prices.<div class="src"><span><i style="background:#14B8A6"></i>Review</span><span><i style="background:#FF7A2F"></i>Guide</span><span><i style="background:#3B6CF6"></i>Forum</span></div>`)}</div>${cmp}`,
    },
    {
      eye: "Voice", soon: true, cap: [["Just", "say", "it."], ["Out", "loud."]],
      html: (k) => `<div class="stat"><span>9:41</span><span>●●●● ▮</span></div><div class="voice"><div class="halo">${avatar()}</div><div class="wave">${"<i></i>".repeat(22)}</div><div class="vlabel">Listening…</div></div><div class="msgs" style="flex:0 0 auto">${me(k + "q", "Let's practise my Spanish")}${ai(k + "a", "¡Claro! ¿Qué tal tu día?")}</div><div class="calls"><span>🎙</span><span class="end">✕</span></div>`,
    },
    {
      eye: "Images", cap: [["Turns", "words"], ["into", "pictures."]],
      html: (k) => `${top()}<div class="msgs">${me(k + "q", "A cosy cabin in the snow at dusk")}${ai(k + "a", `<div class="img"><b style="left:16%;top:12%;width:9%;height:11%;border-radius:50%;background:#fff6d6;box-shadow:0 0 1.2em #fff6d6"></b><b style="left:0;right:0;bottom:0;height:62%;background:#cfc7ea;clip-path:polygon(0 55%,20% 15%,38% 50%,60% 0,82% 40%,100% 18%,100% 100%,0 100%)"></b><b style="left:0;right:0;bottom:0;height:42%;background:#efedf7;clip-path:polygon(0 45%,30% 10%,55% 40%,78% 15%,100% 35%,100% 100%,0 100%)"></b><b style="left:0;right:0;bottom:0;height:18%;background:#fff"></b><b style="left:50%;bottom:14%;width:28%;height:22%;background:#6b3e26"></b><b style="left:46%;bottom:35%;width:36%;height:17%;background:#3d2416;clip-path:polygon(50% 0,100% 100%,0 100%)"></b><b style="left:57%;bottom:20%;width:8%;height:9%;background:#FFC531;box-shadow:0 0 1em .3em #FFC531"></b></div>Here you go! Want a few more?`)}</div>${cmp}`,
    },
    {
      eye: "Files", cap: [["Drop", "in", "a", "file."], ["Get", "the", "gist."]],
      html: (k) => `${top()}<div class="msgs">${me(k + "q", `<div class="file"><span class="pdf">PDF</span><div><b>Lease agreement.pdf</b><small>12 pages</small></div></div>What should I know before I sign?`)}${ai(k + "a", `Three things stand out:<div class="list"><div>Rent is due on the 1st</div><div>Two months' notice to leave</div><div>Pets need written approval</div></div>`)}</div>${cmp}`,
    },
    {
      eye: "Coding & websites", cap: [["Writes", "code,"], ["builds", "websites."]],
      html: (k) => `${top()}<div class="msgs">${me(k + "q", "Build a website for my bakery")}${ai(k + "a", `<div style="width:10.8em"><div class="code"><span class="c">&lt;header&gt;</span>\n  <span class="k">&lt;h1&gt;</span>Rosie's Bakery<span class="k">&lt;/h1&gt;</span>\n  <span class="k">&lt;p&gt;</span><span class="s">Fresh daily</span><span class="k">&lt;/p&gt;</span>\n<span class="c">&lt;/header&gt;</span></div><div class="site"><div class="bar"><i></i><i></i><i></i></div><div class="hero"><h4>Rosie's Bakery</h4><p>Fresh bread every morning</p><span class="ob">Order now</span></div></div></div>`)}</div>${cmp}`,
    },
  ];
  const panes = FEAT.map((f, i) => { const p = pane(ph2.hold); p.innerHTML = f.html("f" + i); return p; });
  ph2.notch();
  const persDivs = panes[1].querySelectorAll(".pers div");
  const bars = [...panes[3].querySelectorAll(".wave i")];
  const vlabel = panes[3].querySelector(".vlabel");
  const halo = panes[3].querySelector(".halo");
  const imgEl = panes[4].querySelector(".img");
  const caps = FEAT.map((f) => Words(sc[3], f.cap, { x: V ? 0 : L.mont.eyeX, y: L.mont.capY, fs: L.mont.capFs, align: V ? "center" : "left", width: V ? W : undefined }));
  const eyes = FEAT.map((f) => { const e = el("div", "abs eyb", sc[3], { fontSize: L.mont.eyeFs + "px" }); e.innerHTML = `<span>${f.eye}</span>` + (f.soon ? `<span class="soon">Coming soon</span>` : ""); return e; });
  const dots = el("div", "abs dots", sc[3]);
  dots.innerHTML = "<i></i>".repeat(NF);
  const dotEls = [...dots.children];

  // 5 · MIMO Agents
  const soonChip = el("div", "abs", sc[4], { fontFamily: "Unbounded", fontWeight: 700, fontSize: L.soon.fs + "px", color: C.INK, background: C.LIME, borderRadius: "999px", padding: "0.4em 1em", whiteSpace: "nowrap", letterSpacing: "0.04em", textTransform: "uppercase", transformOrigin: "50% 50%" });
  soonChip.textContent = "Multi-step workflows";
  const agents = Words(sc[4], [["MIMO", "Agents."]], { x: 0, y: L.agents.y, fs: L.agents.fs, align: "center", width: W, style: { color: "#fff" } });
  const AG = [["Research", "puddle"], ["Writing", "flick"], ["Business", "boot"], ["Creative", "drip"], ["Personal", "mimo"], ["Automation", "scoop"]];
  const crew = AG.map(([n, id], i) => {
    const c = new Creature(id, sc[4]);
    const tag = el("div", "abs", sc[4], { fontFamily: "Unbounded", fontWeight: 700, fontSize: (V ? 34 : 30) + "px", color: "#fff", whiteSpace: "nowrap", transformOrigin: "50% 0" });
    tag.textContent = n;
    return { c, tag, i };
  });

  // 6 · honest, and asks first
  const honest = Words(sc[5], V ? [["Honest", "about"], ["what", "it"], ["can't", "do."]] : [["Honest", "about"], ["what", "it", "can't", "do."]], { x: 0, y: L.honest.y, fs: L.honest.fs, align: "center", width: W });
  const cantSwash = Swash(honest.words[4].line, honest.words[4], "#fff");
  const card = el("div", "abs ask", sc[5], { width: L.card.w + "px", boxSizing: "border-box", transformOrigin: "50% 50%" });
  card.innerHTML = `<div class="who">${avatar()}MIMO</div><p>I found a table for Friday at 8. Shall I book it?</p><div class="btns"><span class="btn go">Yes, book it</span><span class="btn">Not now</span></div><div class="done"><i>✓</i>Booked: Friday at 8</div>`;
  const goBtn = card.querySelector(".go");
  const btns = card.querySelector(".btns"), doneEl = card.querySelector(".done");
  const asks = Words(sc[5], [["And", "it", "asks", "before", "it", "acts."]], { x: 0, y: L.asks.y, fs: L.asks.fs, align: "center", width: W, cls: "body", style: { fontWeight: 800, color: C.PD, whiteSpace: "nowrap" } });

  // 7 · every screen
  const every = Words(sc[6], [["On", "every", "screen."]], { x: 0, y: L.every.y, fs: L.every.fs, align: "center", width: W });
  const mini = (w, h, r, parent, side = false) => {
    const s = el("div", "mini", parent, { width: w + "px", height: h + "px", borderRadius: r + "px", padding: "0", flexDirection: "row", gap: "0" });
    const u = Math.max(14, Math.min(w, h) * 0.045), sh = "box-shadow:0 6px 16px -10px rgba(32,22,51,.4)";
    const bar = (wd, bg, hh = u, ml = "") => `<i style="width:${wd}%;height:${hh}px;border-radius:${u * 0.6}px;background:${bg};${ml};flex-shrink:0;${bg === "#fff" ? sh : ""}"></i>`;
    const side_ = side ? `<div style="width:24%;background:${C.LAV2};display:flex;flex-direction:column;gap:${u * 0.7}px;padding:${u * 1.2}px ${u}px">${bar(70, C.PS, u * 1.2)}${[80, 64, 72, 55, 68].map((x) => bar(x, "#fff", u * 0.8)).join("")}</div>` : "";
    s.innerHTML = side_ + `<div style="flex:1;display:flex;flex-direction:column;justify-content:space-between;padding:${u}px">
      <div style="display:flex;justify-content:center">${bar(28, "#fff", u * 1.4)}</div>
      <div style="display:flex;flex-direction:column;gap:${u * 0.7}px">
        ${bar(48, C.INK, u * 1.6, "margin-left:auto")}${bar(74, "#fff", u * 3)}${bar(36, C.INK, u * 1.6, "margin-left:auto")}${bar(66, "#fff", u * 2.4)}${bar(52, C.INK, u * 1.6, "margin-left:auto")}${bar(58, "#fff", u * 1.6)}
      </div>${bar(100, "#fff", u * 1.8)}</div>`;
    return s;
  };
  const devs = [
    (() => { const d = el("div", "dev", sc[6], { width: "900px", height: "600px" }); el("div", "abs", d, { width: "900px", height: "570px", borderRadius: "30px 30px 8px 8px", background: "#2c3038" }); const m = mini(860, 530, 14, d, true); Object.assign(m.style, { left: "20px", top: "20px" }); el("div", "abs", d, { left: "-80px", top: "566px", width: "1060px", height: "30px", borderRadius: "4px 4px 30px 30px", background: "linear-gradient(180deg,#5b606b,#1f2228)" }); return { el: d, w: 900, h: 600 }; })(),
    (() => { const d = el("div", "dev", sc[6], { width: "330px", height: "680px" }); el("div", "abs", d, { width: "330px", height: "680px", borderRadius: "56px", background: "linear-gradient(135deg,#3a4556,#1b222c)" }); const m = mini(300, 650, 42, d); Object.assign(m.style, { left: "15px", top: "15px" }); return { el: d, w: 330, h: 680 }; })(),
    (() => { const d = el("div", "dev", sc[6], { width: "760px", height: "560px" }); el("div", "abs", d, { width: "760px", height: "560px", borderRadius: "46px", background: "linear-gradient(135deg,#eef0f4,#c3c8d2)" }); el("div", "abs", d, { left: "10px", top: "10px", width: "740px", height: "540px", borderRadius: "38px", background: "#07080b" }); const m = mini(712, 512, 26, d, true); Object.assign(m.style, { left: "24px", top: "24px" }); return { el: d, w: 760, h: 560 }; })(),
  ];
  const DEVPOS = V ? [[540, 760, 0.95], [260, 1470, 0.62], [700, 1470, 0.62]] : [[960, 560, 0.78], [300, 640, 0.75], [1620, 640, 0.75]];

  // 8 · MIMO Labs
  const labs = Words(sc[7], [["MIMO", "Labs."]], { x: 0, y: L.labs.y, fs: L.labs.fs, align: "center", width: W, style: { color: "#fff" } });
  const labsSub = Words(sc[7], [["Try", "what's", "next,", "first."]], { x: 0, y: L.labs.subY, fs: L.labs.subFs, align: "center", width: W, cls: "body", style: { fontWeight: 800, color: C.LIME } });
  const LABS = [["New AI personalities", "flick"], ["Experimental voice", "moon"], ["New ways to interact", "bean"], ["Early access to new features", "lemon"]];
  const labCards = LABS.map(([n, id], i) => {
    const b = L.lab;
    const x = V ? b.x : b.x0 + i * b.dx - b.w / 2, y = V ? b.y0 + i * b.dy : b.y;
    const d = el("div", "card2", sc[7], { left: x + "px", top: y + "px", width: b.w + "px", height: b.h + "px", borderRadius: "40px", flexDirection: b.dir, justifyContent: V ? "flex-start" : "center", gap: V ? "34px" : "26px", padding: V ? "0 44px" : "0 30px", fontSize: b.fs + "px", textAlign: V ? "left" : "center" });
    d.innerHTML = avatar(id) + `<span>${n}</span>`;
    Object.assign(d.querySelector(".av").style, { width: b.av + "px", height: b.av + "px" });
    return d;
  });

  // 9 · free to start
  const free = Words(sc[8], V ? [["Free"], ["to", "start."]] : [["Free", "to", "start."]], { x: 0, y: L.free.y, fs: L.free.fs, align: "center", width: W });
  const nocard = el("div", "abs", sc[8], { fontFamily: "Unbounded", fontWeight: 700, fontSize: L.nocard.fs + "px", color: "#fff", background: C.INK, borderRadius: "999px", padding: "0.5em 1.1em", whiteSpace: "nowrap", transformOrigin: "50% 50%" });
  nocard.textContent = "No credit card needed";
  const tiers = ["Free", "Plus", "Pro"].map((n) => { const d = el("div", "tier", sc[8], { fontSize: L.tiers.fs + "px" }); d.textContent = n; return d; });
  const tierNote = el("div", "abs", sc[8], { fontFamily: "Figtree", fontWeight: 800, fontSize: L.tiers.fs * 0.62 + "px", color: C.INK, whiteSpace: "nowrap", transformOrigin: "50% 50%" });
  tierNote.textContent = "Upgrade any time for more.";
  const mimo6 = new Creature("mimo", sc[8]);

  // 10 · MIMO Business
  const biz = Words(sc[9], L.biz.lines === 2 ? [["MIMO"], ["Business."]] : [["MIMO", "Business."]], { x: 0, y: L.biz.y, fs: L.biz.fs, align: "center", width: W, style: { color: "#fff" } });
  const bizSub = Words(sc[9], [["Built", "for", "teams."]], { x: 0, y: L.biz.subY, fs: L.biz.subFs, align: "center", width: W, cls: "body", style: { fontWeight: 800, color: C.LIME } });
  const BIZ = ["Team workspace", "Shared billing", "Business agents", "Document intelligence", "Team knowledge", "Integrations", "Admin dashboard", "Privacy controls"];
  const bzCards = BIZ.map((n, i) => {
    const b = L.bz, col = i % b.cols, rw = Math.floor(i / b.cols);
    const d = el("div", "card2", sc[9], { left: b.x0 + col * b.dx - b.w / 2 + "px", top: b.y0 + rw * b.dy + "px", width: b.w + "px", height: b.h + "px", borderRadius: "34px", gap: "20px", padding: "0 30px", fontSize: b.fs + "px" });
    d.innerHTML = `<span class="ck" style="width:${b.ck}px;height:${b.ck}px;font-size:${b.ck * 0.55}px">✓</span><span>${n}</span>`;
    return d;
  });

  const bizSoon = limeChip(sc[9], "Coming soon", L.bizSoon.fs);

  // 11 · MIMO Developers
  const devSoon = limeChip(sc[10], "On the roadmap", L.devSoon.fs);
  devSoon.style.background = C.INK; devSoon.style.color = "#fff";
  const dev = Words(sc[10], L.dev.lines === 2 ? [["MIMO"], ["Developers."]] : [["MIMO", "Developers."]], { x: 0, y: L.dev.y, fs: L.dev.fs, align: "center", width: W });
  const devSub = Words(sc[10], [["Build", "with", "MIMO."]], { x: 0, y: L.dev.subY, fs: L.dev.subFs, align: "center", width: W, cls: "body", style: { fontWeight: 800, color: C.PD } });
  const SECS = [
    ["Aa", "Documentation", "How to use MIMO"], ["{ }", "API reference", "Endpoints and models"], ["▶", "Playground", "Test prompts and replies"],
    ["#", "Developer dashboard", "Keys, usage and billing"], ["&lt;/&gt;", "SDKs", "Libraries for your language"], ["+", "Changelog", "New features and updates"],
    ["●", "Status", "Availability and incidents"],
  ];
  const secTiles = SECS.map(([ic, n, d], i) => {
    const b = L.sec, col = i % b.cols, rw = Math.floor(i / b.cols);
    const inRow = Math.min(b.cols, SECS.length - rw * b.cols);
    const cx = W / 2 + (col - (inRow - 1) / 2) * b.dx;
    const t = el("div", "tile", sc[10], { left: cx - b.w / 2 + "px", top: b.y0 + rw * b.dy + "px", width: b.w + "px", height: b.h + "px", borderRadius: "32px", padding: "0 28px" });
    t.innerHTML = `<span class="ic" style="width:${b.ic}px;height:${b.ic}px${ic === "●" ? ";color:#22C55E" : ""}">${ic}</span><b style="font-size:${b.name}px">${n}</b><small style="font-size:${b.sub}px">${d}</small>`;
    return t;
  });
  const DPLANS = [["Developer Free", "Explore the docs and try a limited sandbox."], ["Developer Plus", "A monthly subscription with API credits."], ["Developer Pro", "More credits, higher limits and advanced models."]];
  const dpCards = DPLANS.map(([n, d], i) => {
    const b = L.dp;
    const x = b.horiz ? b.x0 + i * b.dx - b.w / 2 : b.x, y = b.horiz ? b.y : b.y0 + i * b.dy;
    const t = el("div", "tile", sc[10], { left: x + "px", top: y + "px", width: b.w + "px", height: b.h + "px", borderRadius: "40px", padding: "0 44px", gap: "16px" });
    const accent = ["#14B8A6", C.PS, C.INK][i];
    t.innerHTML = `<i style="display:block;width:64px;height:10px;border-radius:5px;background:${accent}"></i><b style="font-size:${b.name}px">${n}</b><small style="font-size:${b.sub}px">${d}</small>`;
    return t;
  });

  // 12 · privacy and trust
  const priv = Words(sc[11], L.priv.lines === 2 ? [["Your", "data"], ["stays", "yours."]] : [["Your", "data", "stays", "yours."]], { x: 0, y: L.priv.y, fs: L.priv.fs, align: "center", width: W, style: { color: "#fff" } });
  const yoursSwash = Swash(priv.words[3].line, priv.words[3]);
  const privSub = Words(sc[11], [["Privacy", "isn't", "the", "price", "of", "affordable", "AI."]], { x: 0, y: L.priv.subY, fs: L.priv.subFs, align: "center", width: W, cls: "body", style: { fontWeight: 800, color: C.LIME } });
  const PROMISES = ["No ads.", "We don't sell your data.", "Delete any chat, any time.", "Your files stay private."];
  const pcCards = PROMISES.map((n, i) => {
    const b = L.pc, col = i % b.cols, rw = Math.floor(i / b.cols);
    const d = el("div", "card2", sc[11], { left: b.x0 + col * b.dx - b.w / 2 + "px", top: b.y0 + rw * b.dy + "px", width: b.w + "px", height: b.h + "px", borderRadius: "36px", gap: "26px", padding: "0 40px", fontSize: b.fs + "px" });
    d.innerHTML = `<span class="ck" style="width:${b.ck}px;height:${b.ck}px;font-size:${b.ck * 0.55}px">✓</span><span>${n}</span>`;
    return d;
  });

  // 13 · lockup
  const mimo8 = new Creature("mimo", sc[LOCK]);
  const wordmark = Words(sc[LOCK], [["m", "i", "m", "o"]], { x: 0, y: 0, fs: L.lock.fs, style: { letterSpacing: "-0.05em" } });
  wordmark.box.querySelectorAll(".line")[0].childNodes.forEach((n) => n.nodeType === 3 && (n.textContent = ""));
  const tagline = Words(sc[LOCK], [["Meet", "your", "new", "favourite", "AI."]], { x: 0, y: L.lock.tagY, fs: L.lock.tagFs, align: "center", width: W, cls: "body", style: { fontWeight: 700 } });
  const chip = el("div", "abs", sc[LOCK], { fontFamily: "Unbounded", fontWeight: 700, fontSize: L.lock.chipFs + "px", color: C.INK, background: C.LIME, borderRadius: "999px", padding: "0.5em 1.1em", whiteSpace: "nowrap", transformOrigin: "50% 50%" });
  chip.textContent = "Launching in 2027";
  const ROW = ["nib", "wedge", "bean", "flick", "drip", "pebble", "moon", "puddle", "lemon", "boot", "peanut", "scoop", "tofu"];
  const row = ROW.map((id, i) => ({ c: new Creature(id, sc[LOCK]), i }));

  /* ---------------- measure ---------------- */
  const items = [];
  const M = {};
  function measure() {
    [phs, ...panes].forEach((p) => p.querySelectorAll(".it").forEach((e) => items.push({ e, b: e.querySelector(".b"), k: e.dataset.k, h: e.offsetHeight })));
    hi.fit(W - 120);
    sharp.fit(W - 120); softSwash.place();
    ask.fit(V ? W - 100 : W - L.ask.x - 60); ews.fit(V ? W - 100 : W - L.ews.x - 60);
    caps.forEach((c) => c.fit(V ? W - 100 : W - L.mont.eyeX - 60));
    honest.fit(W - 120); cantSwash.place();
    asks.fit(W - 100);
    every.fit(W - 120);
    labs.fit(W - 120); labsSub.fit(W - 120);
    free.fit(W - 100);
    biz.fit(W - 100); bizSub.fit(W - 120);
    dev.fit(W - 100); devSub.fit(W - 120);
    priv.fit(W - 100); yoursSwash.place(); privSub.fit(W - 100);
    M.bizSoonW = bizSoon.getBoundingClientRect().width;
    M.devSoonW = devSoon.getBoundingClientRect().width;
    agents.fit(W - 120);
    tagline.fit(W - 120);
    M.eyeW = eyes.map((e) => e.getBoundingClientRect().width);
    M.dotsW = NF * 14 + (NF - 1) * 12 + 40;
    M.nocardW = nocard.getBoundingClientRect().width;
    M.tierW = tiers.map((d) => d.getBoundingClientRect().width);
    M.tierH = tiers[0].getBoundingClientRect().height;
    M.noteW = tierNote.getBoundingClientRect().width;
    M.soonW = soonChip.getBoundingClientRect().width;
    M.chipW = chip.getBoundingClientRect().width;
    M.tagW = crew.map((c) => c.tag.getBoundingClientRect().width);
    const wm = wordmark.box.getBoundingClientRect();
    M.wordW = wm.width; M.wordH = wm.height;
  }

  /* ---------------- render ---------------- */
  const wipe = (layerEl, t, t0, t1 = t0 + 0.6) => {
    const p = E.inOutCubic(prog(t, t0, t1));
    show(layerEl, t >= t0);
    layerEl.style.clipPath = `inset(${(100 - 100 * p).toFixed(2)}% 0 0 0)`;
  };
  const OUTS = [T.s1Out, T.s2Out, T.s3Out, T.s4Out, T.s5Out, T.s6Out, T.s7Out, T.s8Out, T.s9Out, T.s10Out, T.s11Out, T.s12Out];
  const rise = (t, tin, d = 0.75) => E.outQuint(prog(t, tin, tin + d));
  const leave = (t, tout) => E.inOutCubic(prog(t, tout - 0.35, tout + 0.25));
  const inScene = (t, i) => t >= (i ? OUTS[i - 1] - 0.1 : 0) && (i === LOCK || t < OUTS[i] + 0.65);
  const pop = (t, tin, tout, k = 2) => popIn(t, tin, 0.45, k) * (1 - E.inBack(prog(t, tout - 0.35, tout - 0.05), 1.4));
  const animItems = (t) => {
    for (const it of items) {
      const tin = T[it.k];
      const g = E.outCubic(prog(t, tin, tin + 0.3));
      if (g <= 0) { it.e.style.display = "none"; continue; }
      it.e.style.display = "";
      it.e.style.height = (it.h * g).toFixed(2) + "px";
      it.b.style.transform = `scale(${Math.min(popIn(t, tin, 0.4, 2), 1.2).toFixed(4)})`;
    }
  };

  function render(t) {
    BGS.forEach((b, i) => wipe(b, t, OUTS[i]));
    sc.forEach((s, i) => show(s, inScene(t, i)));

    /* 1 · hi */
    if (inScene(t, 0)) {
      hi.words.forEach((w, i) => wordState(w, t, [T.hi, T.im, T.im + 0.12][i], T.s1Out - 0.35 + i * 0.04));
      const up = E.outBack(prog(t, T.peek, T.peek + 0.6), 1.5), out = leave(t, T.s1Out);
      const st = merge(hop(t, T.wave, 0.42, L.mimo1.size * 0.3), { dy: 0, sx: 1, sy: 1, air: false });
      let mood = t < T.hi ? "surprised" : st.air || t < T.im + 0.4 ? "happy" : "hi";
      if (t > T.wave + 0.7 && t < T.wave + 1.2) mood = "wink";
      const l = look(t, [[T.peek + 0.5, 0, -8], [T.im + 0.4, 0, 0]]);
      mimo1.set({ x: L.mimo1.x, y: L.mimo1.y + (1 - up) * L.mimo1.size * 0.9 + out * H * 0.6, size: L.mimo1.size, ...st, mood, lx: l[0], ly: l[1], blink: blinkAt(t, 3.1) });
    }

    /* 2 · sharp mind, soft side, and the family */
    if (inScene(t, 1)) {
      sharp.words.forEach((w, i) => wordState(w, t, (i < 3 ? T.sharp : T.soft) + (i < 3 ? i : i - 3) * 0.1, T.s2Out - 0.35 + i * 0.03));
      softSwash.set(E.inOutCubic(prog(t, T.soft + 0.55, T.soft + 0.9)) * (1 - E.inOutCubic(prog(t, T.s2Out - 0.4, T.s2Out - 0.15))));
      const n = fam.length;
      fam.forEach((f) => {
        const s = popIn(t, T.fam + f.i * 0.06, 0.4, 2.4) * (1 - E.inBack(prog(t, T.s2Out - 0.35 + f.i * 0.015, T.s2Out - 0.05 + f.i * 0.015)));
        if (s <= 0.001) return f.c.hide();
        const st = merge(hop(t, T.famHop1 + (f.i % 2) * 0.03, 0.34, L.fam.size * 0.35), hop(t, T.famHop2 + ((f.i + 1) % 2) * 0.03, 0.34, L.fam.size * 0.35));
        const big = f.c.id === "mimo" ? 1.35 : 1;
        const per = L.fam.perRow, col = f.i % per, rowN = Math.floor(f.i / per), inRow = Math.min(per, n - rowN * per);
        f.c.set({ x: W / 2 + (col - (inRow - 1) / 2) * L.fam.dx + (rowN % 2 ? L.fam.dx * 0.25 : 0), y: L.fam.y + rowN * L.fam.dy, size: L.fam.size * big, scale: s, ...st, mood: st.air ? "happy" : "hi", blink: idleBlink(t, f.i + 30), ly: -4 });
      });
    }

    animItems(t);

    /* 3 · ask anything */
    if (inScene(t, 2)) {
      ask.words.forEach((w, i) => wordState(w, t, T.ask + i * 0.12, T.s3Out - 0.35 + i * 0.03));
      ews.words.forEach((w, i) => wordState(w, t, [T.a1, T.a2, T.a3][i] + 0.1, T.s3Out - 0.3 + i * 0.03));
      const a = rise(t, T.s2Out - 0.05, 0.8), b = leave(t, T.s3Out);
      const p = L.phone;
      placeAt(ph, p.cx, p.cy + (1 - a) * H * 0.8 - b * H * 0.85, p.s);
    }

    /* 4 · feature montage */
    if (inScene(t, 3)) {
      const m = L.mont;
      const a = rise(t, T.s3Out - 0.05, 0.8), b = leave(t, T.s4Out);
      placeAt(ph2, m.cx, m.cy + (1 - a) * H * 0.8 - b * H * 0.85, m.s);
      const cur = Math.max(0, Math.min(NF - 1, Math.floor((t - F0 + 0.1) / FD)));
      panes.forEach((p, i) => {
        const tin = T["f" + i];
        const inP = i === 0 ? 1 : E.outQuint(prog(t, tin - 0.1, tin + 0.45));
        const next = i < NF - 1 ? E.outQuint(prog(t, T["f" + (i + 1)] - 0.1, T["f" + (i + 1)] + 0.45)) : 0;
        show(p, inP > 0 && next < 1);
        p.style.transform = `translateX(${((1 - inP) * 100 - next * 30).toFixed(2)}%)`;
        p.style.filter = next > 0 ? `brightness(${(1 - next * 0.3).toFixed(3)})` : "";
      });
      // personality switch, voice waves, image reveal
      const sel = t >= T.f1 + 0.25 ? 1 : 0;
      persDivs.forEach((d, i) => d.classList.toggle("on", i === sel));
      const speak = t >= T.f3a;
      const amp = t >= T.f3q ? 1 : 0.35;
      bars.forEach((bar, i) => {
        const v = 0.5 + 0.5 * Math.sin(t * (speak ? 13 : 9) + i * 0.9) * Math.sin(t * 4.1 + i * 0.37);
        bar.style.height = (8 + amp * (14 + 70 * v) * (1 - Math.abs(i - 10.5) / 16)).toFixed(1) + "px";
        bar.style.background = speak ? "#8055E8" : "#B9A6F2";
      });
      vlabel.textContent = speak ? "MIMO is speaking" : "Listening…";
      halo.style.transform = `scale(${(1 + 0.05 * Math.sin(t * 6)).toFixed(4)})`;
      const rv = E.outCubic(prog(t, T.f4a + 0.15, T.f4a + 1.0));
      imgEl.style.filter = `blur(${((1 - rv) * 14).toFixed(2)}px) saturate(${(0.4 + 0.6 * rv).toFixed(3)})`;
      // captions
      caps.forEach((c, i) => {
        const tin = T["f" + i] + 0.1, tout = i < NF - 1 ? T["f" + (i + 1)] - 0.05 : T.s4Out - 0.2;
        let k = 0;
        c.words.forEach((w) => wordState(w, t, tin + 0.1 + k++ * 0.07, tout - 0.25 + k * 0.02));
        const es = pop(t, tin, tout + 0.1);
        show(eyes[i], es > 0.01);
        const ex = V ? m.eyeX - M.eyeW[i] / 2 : m.eyeX;
        eyes[i].style.transformOrigin = V ? "50% 50%" : "0 50%";
        eyes[i].style.transform = `translate(${ex}px,${m.eyeY}px) scale(${es.toFixed(4)})`;
      });
      const ds = pop(t, F0, T.s4Out);
      dots.style.transform = `translate(${V ? W / 2 - M.dotsW / 2 + 20 : m.eyeX}px,${m.dotsY}px)`;
      dots.style.opacity = ds.toFixed(3);
      dotEls.forEach((d, i) => { d.style.width = i === cur ? "44px" : "14px"; d.style.background = i === cur ? "#8055E8" : i < cur ? "#B9A6F2" : "#E2DAF5"; });
    }

    /* 5 · MIMO Agents */
    if (inScene(t, 4)) {
      const ss = pop(t, T.soon, T.s5Out);
      show(soonChip, ss > 0.01);
      soonChip.style.transform = `translate(${W / 2 - M.soonW / 2}px,${L.soon.y}px) scale(${ss.toFixed(4)})`;
      agents.words.forEach((w, i) => wordState(w, t, T.agents + i * 0.12, T.s5Out - 0.35 + i * 0.03));
      const g = L.grid;
      crew.forEach(({ c, tag, i }) => {
        const col = i % g.cols, rw = Math.floor(i / g.cols);
        const x = g.x0 + col * g.dx, y = g.y0 + rw * g.dy;
        const s = popIn(t, T.ag0 + i * 0.1, 0.42, 2.2) * (1 - E.inBack(prog(t, T.s5Out - 0.35 + i * 0.02, T.s5Out - 0.05 + i * 0.02), 1.4));
        if (s <= 0.001) { c.hide(); show(tag, false); return; }
        const st = hop(t, T.ag0 + 1.2 + i * 0.06, 0.34, g.size * 0.3);
        c.set({ x, y, size: g.size, scale: s, ...st, mood: st.air ? "happy" : "hi", blink: idleBlink(t, i + 15), ly: -2 });
        show(tag, true);
        tag.style.transform = `translate(${(x - M.tagW[i] / 2).toFixed(1)}px,${y + 14}px) scale(${Math.min(s, 1).toFixed(3)})`;
      });
    }

    /* 6 · honest, and asks first */
    if (inScene(t, 5)) {
      honest.words.forEach((w, i) => wordState(w, t, T.honest + i * 0.1, T.s6Out - 0.35 + i * 0.03));
      cantSwash.set(E.inOutCubic(prog(t, T.honest + 0.7, T.honest + 1.05)) * (1 - E.inOutCubic(prog(t, T.s6Out - 0.4, T.s6Out - 0.15))));
      const cs = popIn(t, T.card, 0.5, 1.8) * (1 - E.inBack(prog(t, T.s6Out - 0.35, T.s6Out - 0.05), 1.4));
      show(card, cs > 0.01);
      const tapS = t >= T.tap ? 1 - Math.abs(0.1 * wob(t, T.tap, 3, 8)) : 1;
      card.style.transform = `translate(${(W - L.card.w) / 2}px,${L.card.y}px) scale(${cs.toFixed(4)})`;
      goBtn.style.transform = `scale(${tapS.toFixed(4)})`;
      goBtn.style.display = "inline-block";
      // Tapped: the button only says it's working. "Booked" appears once the booking is confirmed, in place of the buttons.
      const confirmed = t >= T.booked;
      goBtn.textContent = t >= T.tap ? "Booking…" : "Yes, book it";
      goBtn.style.opacity = t >= T.tap ? "0.75" : "";
      btns.style.display = confirmed ? "none" : "flex";
      doneEl.style.display = confirmed ? "flex" : "none";
      doneEl.style.transform = `scale(${Math.min(popIn(t, T.booked, 0.4, 2), 1.15).toFixed(4)})`;
      asks.words.forEach((w, i) => wordState(w, t, T.asks + i * 0.07, T.s6Out - 0.35 + i * 0.02));
    }

    /* 7 · every screen */
    if (inScene(t, 6)) {
      every.words.forEach((w, i) => wordState(w, t, T.every + i * 0.12, T.s7Out - 0.35 + i * 0.03));
      const b = leave(t, T.s7Out);
      devs.forEach((d, i) => {
        const [cx, cy, s0] = DEVPOS[i];
        const a = E.outBack(prog(t, T.dev0 + i * 0.3, T.dev0 + i * 0.3 + 0.6), 1.3);
        const s = s0 * (0.6 + 0.4 * a), y = cy + (1 - a) * 300 - b * H * 0.9 + Math.sin(t * 2 + i) * 5;
        show(d.el, a > 0);
        d.el.style.opacity = Math.min(1, a * 1.5);
        d.el.style.transform = `translate(${(cx - (d.w / 2) * s).toFixed(1)}px,${(y - (d.h / 2) * s).toFixed(1)}px) scale(${s.toFixed(4)})`;
      });
    }

    /* 8 · MIMO Labs */
    if (inScene(t, 7)) {
      labs.words.forEach((w, i) => wordState(w, t, T.labs + i * 0.12, T.s8Out - 0.35 + i * 0.03));
      labsSub.words.forEach((w, i) => wordState(w, t, T.labsSub + i * 0.07, T.s8Out - 0.3 + i * 0.02));
      labCards.forEach((d, i) => {
        const s = pop(t, T.lab0 + i * 0.15, T.s8Out + i * 0.03, 1.8);
        show(d, s > 0.01);
        d.style.transform = `scale(${s.toFixed(4)}) translateY(${(Math.sin(t * 2.2 + i) * 4).toFixed(1)}px)`;
      });
    }

    /* 9 · free to start, and the plans */
    if (inScene(t, 8)) {
      free.words.forEach((w, i) => wordState(w, t, T.free + i * 0.1, T.s9Out - 0.35 + i * 0.03, 0.5));
      const ns = pop(t, T.nocard, T.s9Out);
      show(nocard, ns > 0.01);
      nocard.style.transform = `translate(${W / 2 - M.nocardW / 2}px,${L.nocard.y}px) scale(${ns.toFixed(4)})`;
      const gap = 24, tot = M.tierW.reduce((a, b) => a + b, 0) + gap * 2;
      let x = W / 2 - tot / 2;
      tiers.forEach((d, i) => {
        const s = pop(t, T.plans + i * 0.15, T.s9Out + i * 0.02);
        show(d, s > 0.01);
        const on = i === 0;
        d.style.background = on ? C.INK : "#fff"; d.style.color = on ? "#fff" : C.INK;
        d.style.transform = `translate(${x}px,${L.tiers.y}px) scale(${s.toFixed(4)})`;
        x += M.tierW[i] + gap;
      });
      const nts = pop(t, T.plans + 0.5, T.s9Out);
      show(tierNote, nts > 0.01);
      tierNote.style.transform = `translate(${W / 2 - M.noteW / 2}px,${L.tiers.y + M.tierH + 22}px) scale(${nts.toFixed(4)})`;
      const up = E.outBack(prog(t, T.free + 0.2, T.free + 0.7), 1.5), out = leave(t, T.s9Out);
      const st = hop(t, T.freeHop, 0.42, L.mimo6.size * 0.4);
      mimo6.set({ x: L.mimo6.x, y: L.mimo6.y + (1 - up) * 600 + out * 700, size: L.mimo6.size, ...st, mood: st.air || t < T.free + 0.9 ? "happy" : "hi", ly: -6, blink: idleBlink(t, 61) });
    }

    /* 10 · MIMO Business */
    if (inScene(t, 9)) {
      biz.words.forEach((w, i) => wordState(w, t, T.biz + i * 0.12, T.s10Out - 0.35 + i * 0.03));
      bizSub.words.forEach((w, i) => wordState(w, t, T.bizSub + i * 0.07, T.s10Out - 0.3 + i * 0.02));
      bzCards.forEach((d, i) => {
        const s = pop(t, T.biz0 + i * 0.09, T.s10Out + i * 0.015, 1.8);
        show(d, s > 0.01);
        d.style.transform = `scale(${s.toFixed(4)})`;
      });
      const bs = pop(t, T.bizSoon, T.s10Out);
      show(bizSoon, bs > 0.01);
      bizSoon.style.transform = `translate(${W / 2 - M.bizSoonW / 2}px,${L.bizSoon.y}px) scale(${bs.toFixed(4)})`;
    }

    /* 11 · MIMO Developers */
    if (inScene(t, 10)) {
      const ds = pop(t, T.devSoon, T.s11Out);
      show(devSoon, ds > 0.01);
      devSoon.style.transform = `translate(${W / 2 - M.devSoonW / 2}px,${L.devSoon.y}px) scale(${ds.toFixed(4)})`;
      dev.words.forEach((w, i) => wordState(w, t, T.dev + i * 0.12, T.s11Out - 0.35 + i * 0.03));
      devSub.words.forEach((w, i) => wordState(w, t, T.devSub + i * 0.07, T.s11Out - 0.3 + i * 0.02));
      secTiles.forEach((d, i) => {
        const s = pop(t, T.sec0 + i * 0.08, T.secOut + 0.3 + i * 0.02, 1.8);
        show(d, s > 0.01);
        d.style.transform = `scale(${s.toFixed(4)})`;
      });
      dpCards.forEach((d, i) => {
        const s = pop(t, T.dp0 + i * 0.15, T.s11Out + i * 0.02, 1.8);
        show(d, s > 0.01);
        d.style.transform = `scale(${s.toFixed(4)}) translateY(${(Math.sin(t * 2.2 + i) * 4).toFixed(1)}px)`;
      });
    }

    /* 12 · privacy and trust */
    if (inScene(t, 11)) {
      priv.words.forEach((w, i) => wordState(w, t, T.priv + i * 0.12, T.s12Out - 0.35 + i * 0.03));
      yoursSwash.set(E.inOutCubic(prog(t, T.priv + 0.6, T.priv + 0.95)) * (1 - E.inOutCubic(prog(t, T.s12Out - 0.4, T.s12Out - 0.15))));
      privSub.words.forEach((w, i) => wordState(w, t, T.privSub + i * 0.06, T.s12Out - 0.3 + i * 0.02));
      pcCards.forEach((d, i) => {
        const s = pop(t, T.pc0 + i * 0.15, T.s12Out + i * 0.02, 1.8);
        show(d, s > 0.01);
        d.style.transform = `scale(${s.toFixed(4)})`;
      });
    }

    /* 13 · lockup */
    if (t >= T.s12Out - 0.1) {
      const lc = L.lock;
      const fall = E.inCubic(prog(t, T.s12Out + 0.1, T.mergeEnd));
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
      if (t >= T.s12Out + 0.1) mimo8.set({ x, y, size, ...st2, mood: md, lx: l[0], ly: l[1], blink: blinkAt(t, T.mergeEnd + 1.6) + blinkAt(t, T.end - 0.6) });
      else mimo8.hide();
      wordmark.box.style.left = W / 2 - total / 2 + lc.size * 0.7 + gap + "px";
      wordmark.box.style.top = lc.wordY - M.wordH * 0.5 + "px";
      wordmark.words.forEach((w, i) => wordState(w, t, T.word + i * 0.08, null, 0.5));
      tagline.words.forEach((w, i) => wordState(w, t, T.tagline + i * 0.07, null));
      const cs = popIn(t, T.chip, 0.45, 2);
      show(chip, cs > 0.01);
      chip.style.transform = `translate(${W / 2 - M.chipW / 2}px,${lc.chipY}px) scale(${cs})`;
      row.forEach((r) => {
        const s = popIn(t, T.row + r.i * 0.03, 0.4, 2.4);
        if (s <= 0.001) return r.c.hide();
        const s3 = hop(t, T.finalHop + Math.abs(r.i - 6) * 0.04, 0.34, lc.rowSize * 0.3);
        r.c.set({ x: W / 2 + (r.i - 6) * lc.rowDx, y: lc.rowY, size: lc.rowSize, scale: s, ...s3, mood: s3.air ? "happy" : "hi", blink: idleBlink(t, r.i + 20), lx: (6 - r.i) * 0.5, ly: -3 });
      });
    }
  }

  K.start(render, measure);
})();
