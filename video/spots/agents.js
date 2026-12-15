/* "MIMO Agents." A 31 s teaser for MIMO Agents, which aren't built yet: it ends on "Coming soon", and every agent that
 * would do something in the world asks first (Send / Discard, Add / Change), the way MIMO is meant to work.
 *
 *  0.0–3.75   On ink: "Meet your" / "AI workforce." Six agents pop in, each one a member of the family.
 *  3.75–23.25 One phone, six agents, 3.25 s each. The screen slides to the next agent's chat; the caption names it.
 *             Research · Writing · Business · Creative · Personal Assistant · Automation
 * 23.25–26.0  On ink: all six together. "Different jobs." / "One MIMO." Everything leaves before the white comes in.
 * 26.0–30.8   Lockup, held: Mimo, the wordmark, "MIMO Agents", "Coming soon".
 *
 * No URL anywhere. Music markers (dive, irisEnd, chatOut, freeOut, mergeEnd, finalHop) are read by audio.py. */
(function () {
  const K = window.KIT;
  const { W, H, V, E, C, CRE, el, show, prog, lerp, wob, hop, merge, blinkAt, idleBlink, look, popIn, wordState, Words, Swash, Creature } = K;

  /* ---------------- the agents ---------------- */
  const CHECK = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="#201633" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const AG = [
    {
      name: "Research Agent", does: ["Search", "Read", "Summarise"], who: "puddle", bg: "#F5F0FF", line: "Digs in so you don't have to.",
      hist: ["Summarise this article in 3 points", "Done. Three points, each linked to its paragraph."],
      ask: "Find good sources on how sleep affects memory",
      card: `<div class="card"><h5>8 sources found</h5><div class="src"><i></i>Review article · 2023</div><div class="src"><i></i>University sleep lab study</div><div class="src"><i></i>Plain-language explainer</div><div class="note">Summary ready. Want the short version?</div></div>`,
    },
    {
      name: "Writing Agent", does: ["Draft", "Rewrite", "Proofread"], who: "flick", bg: "#FCEBFD", line: "Your words, only sharper.",
      hist: ["Fix the tone of this email", "Friendlier now, and half the length."],
      ask: "Make my cover letter sound more like me",
      card: `<div class="card"><h5>Draft 2 · warmer, shorter</h5><p class="quote">“I like building things people actually use, and I'd love to do that with your team.”</p><div class="tags"><span>Friendly</span><span>-40% length</span></div></div>`,
    },
    {
      name: "Business Agent", does: ["Leads", "Emails", "Follow-ups"], who: "boot", bg: "#E3F9EA", line: "Keeps the pipeline moving.",
      hist: ["Prep my notes for the 2pm call", "Ready: agenda, open questions and next steps."],
      ask: "Follow up with yesterday's leads",
      card: `<div class="card"><div class="mail"><b>To:</b> Sam, Priya</div><div class="mail"><b>Subject:</b> Great to meet you</div><p class="quote">Thanks for stopping by yesterday. Happy to show you more this week?</p><div class="btns"><span class="btn go" data-tap>Send email</span><span class="btn">Discard</span></div></div>`,
      after: "Sent. I'll let you know when they reply.",
    },
    {
      name: "Creative Agent", does: ["Names", "Ideas", "Captions"], who: "drip", bg: "#FFEDE3", line: "Ideas on tap.",
      hist: ["Logo ideas for a bakery", "A wheat swirl, a smiling loaf, or a rolling pin?"],
      ask: "Name ideas for my little bakery",
      card: `<div class="card"><h5>Five names to try</h5><div class="tags big"><span>Crumb &amp; Co.</span><span>Rise Up</span><span>Butter Days</span><span>The Daily Loaf</span><span>Knead More</span></div></div>`,
    },
    {
      name: "Personal Assistant", does: ["Reminders", "Plans", "Lists"], who: "mimo", bg: "#ECE4FF", line: "Your day, handled.",
      hist: ["What's on tomorrow?", "Dentist at 9, then lunch with Sam at 1."],
      ask: "Remind me to call Mum on Sunday",
      card: `<div class="card"><div class="rem"><span class="day">SUN</span><span><b>Call Mum</b><br>Sunday · 11:00</span></div><div class="btns"><span class="btn go" data-tap>Add reminder</span><span class="btn">Change</span></div></div>`,
      after: "Added. I'll nudge you on Sunday morning.",
    },
    {
      name: "Automation Agent", does: ["Schedules", "Digests", "Routines"], who: "scoop", bg: "#E2F5FE", line: "Set it once. It keeps going.",
      hist: ["Tidy my downloads every Friday", "Done. It runs every Friday at 17:00."],
      ask: "Every Monday, sum up my unread newsletters",
      card: `<div class="card"><h5>Weekly digest</h5><div class="tg"><span>Every Monday · 08:00</span><span class="sw" data-sw="0"><i></i></span></div><div class="tg"><span>Ask me before sending anything</span><span class="sw" data-sw="1"><i></i></span></div></div>`,
      after: "All set. Your first digest arrives Monday.",
    },
  ];

  /* ---------------- timeline (120 BPM) ---------------- */
  const DUR = 3.25, A0 = 3.75;
  const T = {
    end: 30.8,
    meet: 0.4, work: 0.9, team: 1.6, phoneIn: A0 - 0.1,
    gridIn: A0 + 6 * DUR, diff: A0 + 6 * DUR + 0.5, one: A0 + 6 * DUR + 1.1, s5Out: 26.0,
    word: 27.4, tagline: 27.9, chip: 28.4, finalHop: 29.1, wink: 29.9,
  };
  Object.assign(T, { dive: A0 + 2 * DUR, irisEnd: A0 + 2 * DUR, chatOut: A0 + 4 * DUR, freeOut: T.gridIn, mergeEnd: 26.95 });
  const at = (i) => A0 + i * DUR;
  const S = (i) => ({ ask: at(i) + 0.3, ty: at(i) + 0.7, card: at(i) + 1.1, tap: at(i) + 1.8, after: at(i) + 2.1 });

  const CUES = [];
  const cue = (t, sfx, o = {}) => CUES.push({ t: +t.toFixed(4), sfx, ...o });
  cue(T.meet, "word", { note: 0 }); cue(T.work, "word", { note: 7 });
  cue(T.work + 0.5, "swish", { dur: 0.35 });
  for (let i = 0; i < 6; i++) cue(T.team + i * 0.12, "pop", { note: [0, 4, 7, 9, 12, 16][i], gain: 0.6, pan: i / 2.5 - 1 });
  cue(A0 - 0.2, "whoosh", { dur: 0.5, dir: "up" });
  AG.forEach((a, i) => {
    const s = S(i);
    if (i) cue(at(i) - 0.05, "swish", { dur: 0.45 });
    cue(at(i) + 0.1, "word", { note: [0, 4, 7, 12, 9, 14][i], gain: 0.6 });
    cue(s.ask, "send", { gain: 0.8 });
    cue(s.ty, "blip", { gain: 0.35, note: 7 });
    cue(s.card, "pop", { note: 12 });
    if (a.card.includes("data-tap")) { cue(s.tap, "thump", { gain: 0.6 }); cue(s.tap + 0.03, "check", { note: 12 }); }
    if (a.card.includes("data-sw")) { cue(s.tap, "check", { note: 9, gain: 0.6 }); cue(s.tap + 0.25, "check", { note: 14, gain: 0.6 }); }
    if (a.after) cue(s.after, "pop", { note: 16, gain: 0.5 });
  });
  cue(T.gridIn, "whoosh", { dur: 0.5, dir: "out" });
  for (let i = 0; i < 6; i++) cue(T.gridIn + 0.3 + i * 0.08, "blip", { gain: 0.4, note: i * 2, pan: i / 2.5 - 1 });
  cue(T.diff, "word", { note: 4 }); cue(T.one, "word", { note: 12 });
  cue(T.one + 0.45, "swish", { dur: 0.35 });
  cue(T.s5Out, "riser", { dur: T.mergeEnd - T.s5Out });
  cue(T.mergeEnd, "impact");
  for (let i = 0; i < 4; i++) cue(T.word + i * 0.08, "key", { seed: 110 + i, gain: 1.4 });
  cue(T.tagline, "word", { note: 4, gain: 0.6 });
  cue(T.chip, "pop", { note: 12, gain: 0.6 });
  cue(T.finalHop + 0.4, "chime");
  cue(T.wink, "blip", { gain: 0.6 });
  window.TIMELINE = { T };
  window.CUES = CUES;
  window.VO = [];

  /* ---------------- styles ---------------- */
  const css = document.createElement("style");
  css.textContent = `
    .dev { position:absolute; left:0; top:0; transform-origin:0 0; }
    .scr { position:absolute; overflow:hidden; font-family:Figtree,sans-serif; color:${C.INK}; background:#FBF9FF; display:flex; flex-direction:column; line-height:1.35; font-weight:500; }
    .hdr { display:flex; align-items:center; justify-content:space-between; padding:.9em 1.1em .5em; }
    .pill { display:flex; align-items:center; gap:.4em; background:#fff; border-radius:999px; padding:.3em .9em .3em .3em; font:700 .82em Unbounded,sans-serif; box-shadow:0 .3em 1em -.6em rgba(32,22,51,.45); white-space:nowrap; }
    .pill .av { width:1.7em; height:1.7em; }
    .rb { width:2.4em; height:2.4em; border-radius:50%; background:#fff; display:grid; place-items:center; box-shadow:0 .3em 1em -.6em rgba(32,22,51,.45); }
    .msgs { flex:1; min-height:0; display:flex; flex-direction:column; justify-content:flex-end; padding:0 1em .6em; overflow:hidden; }
    .does { display:flex; justify-content:center; gap:.4em; padding:.35em 1em .2em; }
    .does span { background:#fff; border:1px solid ${C.LINE}; border-radius:999px; padding:.3em .8em; font-size:.82em; font-weight:700; color:${C.INK2}; }
    .hello { text-align:center; color:${C.INK3}; font-size:.8em; font-weight:700; padding-bottom:.4em; }
    .it { padding-top:.65em; flex-shrink:0; }
    .me { margin-left:auto; width:fit-content; max-width:80%; background:${C.INK}; color:#fff; border-radius:1.2em 1.2em .35em 1.2em; padding:.6em .95em; transform-origin:100% 100%; }
    .ai { display:flex; align-items:flex-end; gap:.45em; transform-origin:0 100%; }
    .ai .av { width:1.9em; height:1.9em; flex-shrink:0; }
    .bub { background:#fff; border-radius:1.2em 1.2em 1.2em .35em; padding:.7em .95em; max-width:84%; box-shadow:0 .4em 1.2em -.7em rgba(32,22,51,.35); }
    .dots { display:flex; gap:.3em; padding:.25em .1em; }
    .dots i { width:.5em; height:.5em; border-radius:50%; background:${C.PS}; display:block; }
    .card h5 { margin:0 0 .5em; font:800 .9em Unbounded,sans-serif; letter-spacing:-.02em; }
    .src { display:flex; align-items:center; gap:.5em; padding:.25em 0; font-size:.92em; }
    .src i { width:.55em; height:.55em; border-radius:50%; background:${C.PS}; display:block; flex-shrink:0; }
    .note { margin-top:.5em; color:${C.INK2}; font-size:.9em; }
    .quote { margin:.2em 0 .6em; color:${C.INK2}; }
    .tags { display:flex; flex-wrap:wrap; gap:.35em; }
    .tags span { background:${C.LAV}; border-radius:999px; padding:.25em .7em; font-size:.85em; font-weight:700; color:${C.PD}; }
    .tags.big span { font-size:.95em; background:#FFF3EA; color:#B4471A; }
    .mail { font-size:.9em; padding:.1em 0; border-bottom:1px solid ${C.LINE}; padding-bottom:.35em; margin-bottom:.35em; }
    .btns { display:flex; gap:.45em; margin-top:.2em; }
    .btn { border-radius:999px; padding:.45em .8em; font-weight:700; font-size:.9em; border:1px solid ${C.LINE}; color:${C.INK2}; white-space:nowrap; }
    .btn.go { background:${C.INK}; color:#fff; border-color:${C.INK}; }
    .rem { display:flex; align-items:center; gap:.7em; margin-bottom:.7em; }
    .day { width:2.8em; height:2.8em; border-radius:.8em; background:${C.LIME}; display:grid; place-items:center; font:800 .75em Unbounded,sans-serif; flex-shrink:0; }
    .tg { display:flex; align-items:center; justify-content:space-between; gap:.6em; padding:.4em 0; font-size:.92em; }
    .sw { width:2.4em; height:1.4em; border-radius:999px; background:${C.LAV2}; position:relative; flex-shrink:0; display:block; }
    .sw i { position:absolute; top:.15em; left:.15em; width:1.1em; height:1.1em; border-radius:50%; background:#fff; display:block; box-shadow:0 .1em .3em rgba(32,22,51,.3); }
    .cmp { display:flex; align-items:center; gap:.5em; padding:.4em 1em 1.1em; }
    .plus { width:2.4em; height:2.4em; border-radius:50%; background:#fff; display:grid; place-items:center; box-shadow:0 .3em 1em -.6em rgba(32,22,51,.45); flex-shrink:0; font-weight:700; }
    .field { flex:1; height:2.4em; border-radius:999px; background:#fff; border:1px solid ${C.LINE}; display:flex; align-items:center; padding:0 1em; color:${C.INK3}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; display:block; line-height:2.4em; }
    .stat { display:flex; justify-content:space-between; align-items:center; padding:.8em 1.5em 0; font-weight:700; font-size:.8em; }
  `;
  document.head.appendChild(css);

  const avatar = (id, cls = "av") => {
    const c = CRE[id], f = c.face, s = f.size, Lx = f.x - f.gap / 2, Rx = f.x + f.gap / 2;
    return `<svg class="${cls}" viewBox="18 18 164 164"><path d="${c.path}" fill="${c.color}"/><g transform="rotate(${f.rot} ${f.x} ${f.y})"><ellipse cx="${Lx}" cy="${f.y}" rx="${7.5 * s}" ry="${9.5 * s}" fill="${c.eye}"/><ellipse cx="${Rx}" cy="${f.y + s}" rx="${6 * s}" ry="${7.8 * s}" fill="${c.eye}"/></g></svg>`;
  };
  const status = `<div class="stat"><span>9:41</span><span>●●●● ▮</span></div>`;

  /* ---------------- build ---------------- */
  const stage = K.stage;
  const layer = (bg) => el("div", "abs", stage, { width: W + "px", height: H + "px", background: bg });
  const bgInk = layer(C.INK);
  const bgs = AG.map((a) => layer(a.bg));
  const bgInk2 = layer(C.INK), bgWhite = layer("#fff");
  const s1 = el("div", "abs", stage), s2 = el("div", "abs", stage), s3 = el("div", "abs", stage), s5 = el("div", "abs", stage);

  const L = V
    ? {
        meet: { y: 520, fs: 150 }, team: { y: 1380, size: 150, dx: 160 },
        phone: { cx: 540, cy: 930, s: 1.3 },
        name: { y: 1585, fs: 80 }, line: { y: 1700, fs: 50 }, who: { x: 880, y: 1540, size: 240 }, eyebrow: { y: 150 },
        grid: { cols: 2, x0: 290, dx: 500, y0: 860, dy: 380, size: 210 }, diff: { y: 260, fs: 130 },
        lock: { mimoY: 760, size: 330, wordY: 800, fs: 170, tagY: 1075, tagFs: 70, chipY: 1240, chipFs: 42 },
      }
    : {
        meet: { y: 210, fs: 170 }, team: { y: 900, size: 140, dx: 200 },
        phone: { cx: 640, cy: 545, s: 1.0 },
        name: { y: 400, fs: 92, x: 1040 }, line: { y: 530, fs: 52, x: 1040 }, who: { x: 1560, y: 980, size: 300 }, eyebrow: { y: 300, x: 1040 },
        grid: { cols: 3, x0: 460, dx: 500, y0: 600, dy: 330, size: 170 }, diff: { y: 120, fs: 130 },
        lock: { mimoY: 380, size: 300, wordY: 400, fs: 180, tagY: 630, tagFs: 64, chipY: 770, chipFs: 38 },
      };

  // 1 · intro
  const meet = Words(s1, [["Meet", "your"], ["AI", "workforce."]], { x: 0, y: L.meet.y, fs: L.meet.fs, align: "center", width: W, style: { color: "#fff" } });
  const workSwash = Swash(meet.words[3].line, meet.words[3]);
  const team = AG.map((a) => new Creature(a.who, s1));

  // 2 · the phone and its six screens
  const ph = { w: 430, h: 900 };
  ph.el = el("div", "dev", s2, { width: "430px", height: "900px" });
  el("div", "abs", ph.el, { width: "430px", height: "900px", borderRadius: "74px", background: "linear-gradient(135deg,#3a4556,#232b37 38%,#1b222c 62%,#2e3846)", boxShadow: "inset 0 0 0 3px #495467, 0 40px 80px -40px rgba(32,22,51,.6)" });
  el("div", "abs", ph.el, { left: "10px", top: "10px", width: "410px", height: "880px", borderRadius: "64px", background: "#05070a" });
  const port = el("div", "abs", ph.el, { left: "22px", top: "22px", width: "386px", height: "856px", borderRadius: "54px", overflow: "hidden", background: "#FBF9FF" });
  const screens = AG.map((a, i) => {
    const s = el("div", "scr", port, { left: 0, top: 0, width: "386px", height: "856px", fontSize: "22px" });
    s.innerHTML = `${status}<div class="hdr"><span class="rb">‹</span><span class="pill">${avatar(a.who)}${a.name}</span><span class="rb">⋯</span></div>
      <div class="does">${a.does.map((d) => `<span>${d}</span>`).join("")}</div>
      <div class="msgs"><div class="hello">Earlier today</div>
        <div class="it"><div class="me">${a.hist[0]}</div></div>
        <div class="it"><div class="ai">${avatar(a.who)}<div class="bub">${a.hist[1]}</div></div></div>
        <div class="hello" style="padding-top:.9em">Now</div>
        <div class="it" data-k="a${i}m"><div class="me b">${a.ask}</div></div>
        <div class="it" data-k="a${i}t"><div class="ai b">${avatar(a.who)}<div class="bub"><div class="dots"><i></i><i></i><i></i></div></div></div></div>
        <div class="it" data-k="a${i}c"><div class="ai b">${avatar(a.who)}<div class="bub">${a.card}</div></div></div>
        ${a.after ? `<div class="it" data-k="a${i}x"><div class="ai b">${avatar(a.who)}<div class="bub">${a.after}</div></div></div>` : ""}
      </div><div class="cmp"><span class="plus">+</span><span class="field">Message ${a.name}…</span></div>`;
    return s;
  });
  el("div", "abs", ph.el, { left: "199px", top: "36px", width: "32px", height: "32px", borderRadius: "50%", background: "#05070a" });
  [[200, 70], [300, 110]].forEach(([y, h]) => el("div", "abs", ph.el, { left: "-5px", top: y + "px", width: "6px", height: h + "px", borderRadius: "4px 0 0 4px", background: "#2b3442" }));

  const eyebrow = el("div", "abs", s2, { fontFamily: "Unbounded", fontWeight: 700, fontSize: (V ? 34 : 30) + "px", color: C.INK, background: "#fff", borderRadius: "999px", padding: "0.45em 1em", whiteSpace: "nowrap", letterSpacing: "0.04em", textTransform: "uppercase" });
  eyebrow.textContent = "MIMO Agents";
  const names = AG.map((a) => Words(s2, [[a.name]], { x: V ? 0 : L.name.x, y: L.name.y, fs: L.name.fs, align: V ? "center" : "left", width: V ? W : undefined }));
  const lines = AG.map((a) => Words(s2, [a.line.split(" ")], { x: V ? 0 : L.line.x, y: L.line.y, fs: L.line.fs, align: V ? "center" : "left", width: V ? W : undefined, cls: "body", style: { fontWeight: 700, color: C.INK2, whiteSpace: "nowrap" } }));
  const whos = AG.map((a) => new Creature(a.who, s2));

  // 3 · all six
  const diff = Words(s3, V ? [["Different", "jobs."], ["One", "MIMO."]] : [["Different", "jobs."], ["One", "MIMO."]], { x: 0, y: L.diff.y, fs: L.diff.fs, align: "center", width: W, style: { color: "#fff" } });
  const oneSwash = Swash(diff.words[3].line, diff.words[3]);
  const crew = AG.map((a, i) => {
    const c = new Creature(a.who, s3);
    const tag = el("div", "abs", s3, { fontFamily: "Unbounded", fontWeight: 700, fontSize: (V ? 34 : 30) + "px", color: "#fff", whiteSpace: "nowrap", transformOrigin: "50% 0" });
    tag.textContent = a.name;
    return { c, tag, i };
  });

  // 5 · lockup
  const mimo5 = new Creature("mimo", s5);
  const wordmark = Words(s5, [["m", "i", "m", "o"]], { x: 0, y: 0, fs: L.lock.fs, style: { letterSpacing: "-0.05em" } });
  wordmark.box.querySelectorAll(".line")[0].childNodes.forEach((n) => n.nodeType === 3 && (n.textContent = ""));
  const tagline = Words(s5, [["MIMO", "Agents"]], { x: 0, y: L.lock.tagY, fs: L.lock.tagFs, align: "center", width: W });
  const chip = el("div", "abs", s5, { fontFamily: "Unbounded", fontWeight: 700, fontSize: L.lock.chipFs + "px", color: C.INK, background: C.LIME, borderRadius: "999px", padding: "0.5em 1.1em", whiteSpace: "nowrap", letterSpacing: "-0.01em", transformOrigin: "50% 50%" });
  chip.textContent = "Coming soon";

  /* ---------------- measure ---------------- */
  const items = [];
  const M = {};
  function measure() {
    port.querySelectorAll(".it[data-k]").forEach((e) => items.push({ e, b: e.querySelector(".b"), k: e.dataset.k, h: e.offsetHeight, scr: e.closest(".scr") }));
    meet.fit(W - 120); workSwash.place();
    names.forEach((n) => n.fit(V ? W - 100 : W - L.name.x - 60));
    lines.forEach((n) => n.fit(V ? W - 100 : W - L.line.x - 60));
    diff.fit(W - 120); oneSwash.place();
    tagline.fit(W - 120);
    M.chipW = chip.getBoundingClientRect().width;
    M.eyeW = eyebrow.getBoundingClientRect().width;
    M.tagW = crew.map((c) => c.tag.getBoundingClientRect().width);
    const wm = wordmark.box.getBoundingClientRect();
    M.wordW = wm.width; M.wordH = wm.height;
  }

  function setItems(t) {
    for (const it of items) {
      const i = +it.k[1], kind = it.k[2], s = S(i);
      const [tin, tout] = kind === "m" ? [s.ask, null] : kind === "t" ? [s.ty, s.card - 0.05] : kind === "c" ? [s.card, null] : [s.after, null];
      const g = E.outCubic(prog(t, tin, tin + 0.28));
      const c = tout != null ? E.inOutCubic(prog(t, tout, tout + 0.18)) : 0;
      const hh = it.h * g * (1 - c);
      if (hh < 0.5) { it.e.style.display = "none"; continue; }
      it.e.style.display = "";
      it.e.style.height = hh.toFixed(2) + "px";
      it.b.style.transform = `scale(${(Math.min(popIn(t, tin, 0.4, 2), 1.2) * (1 - c)).toFixed(4)})`;
      if (kind === "t") it.b.querySelectorAll(".dots i").forEach((d, j) => (d.style.transform = `translateY(${(-4 * Math.max(0, Math.sin(t * 9 - j * 0.9))).toFixed(2)}px)`));
      if (kind === "c") {
        const tap = it.e.querySelector("[data-tap]");
        if (tap) {
          const p = t >= s.tap ? 0.12 * wob(t, s.tap, 3, 8) : 0;
          tap.style.transform = `scale(${(1 - Math.abs(p)).toFixed(4)})`;
          tap.style.background = t >= s.tap ? C.LIME : "";
          tap.style.color = t >= s.tap ? C.INK : "";
          tap.style.borderColor = t >= s.tap ? C.LIME : "";
        }
        it.e.querySelectorAll("[data-sw]").forEach((sw) => {
          const p = E.outBack(prog(t, s.tap + sw.dataset.sw * 0.25, s.tap + sw.dataset.sw * 0.25 + 0.3), 1.6);
          sw.style.background = p > 0.5 ? C.LIME : "";
          sw.firstChild.style.transform = `translateX(${(p * 1.0).toFixed(3)}em)`;
        });
      }
    }
  }

  /* ---------------- render ---------------- */
  const wipe = (layerEl, t, t0, t1) => {
    const p = E.inOutCubic(prog(t, t0, t1));
    show(layerEl, t >= t0);
    layerEl.style.clipPath = `inset(${(100 - 100 * p).toFixed(2)}% 0 0 0)`;
  };
  const side = (layerEl, t, t0, t1) => {
    const p = E.inOutCubic(prog(t, t0, t1));
    show(layerEl, t >= t0);
    layerEl.style.clipPath = `inset(0 0 0 ${(100 - 100 * p).toFixed(2)}%)`;
  };

  function render(t) {
    wipe(bgs[0], t, A0 - 0.25, A0 + 0.35);
    for (let i = 1; i < 6; i++) side(bgs[i], t, at(i) - 0.1, at(i) + 0.5);
    wipe(bgInk2, t, T.gridIn - 0.1, T.gridIn + 0.5);
    wipe(bgWhite, t, T.s5Out + 0.35, T.s5Out + 0.85);
    show(s1, t < A0 + 0.5);
    show(s2, t >= A0 - 0.4 && t < T.gridIn + 0.6);
    show(s3, t >= T.gridIn && t < T.mergeEnd);
    show(s5, t >= T.s5Out + 0.35);

    /* 1 · intro */
    if (t < A0 + 0.5) {
      meet.words.forEach((w, i) => wordState(w, t, [T.meet, T.meet + 0.12, T.work, T.work + 0.12][i], A0 - 0.45 + i * 0.03));
      workSwash.set(E.inOutCubic(prog(t, T.work + 0.5, T.work + 0.85)) * (t < A0 - 0.35 ? 1 : 0));
      team.forEach((c, i) => {
        const sc = popIn(t, T.team + i * 0.12, 0.42, 2.2) * (1 - E.inBack(prog(t, A0 - 0.45 + i * 0.03, A0 - 0.1 + i * 0.03)));
        if (sc <= 0.001) return c.hide();
        const st = hop(t, 2.75 + (i % 2) * 0.06, 0.34, L.team.size * 0.3);
        c.set({ x: W / 2 + (i - 2.5) * L.team.dx, y: L.team.y, size: L.team.size, scale: sc, ...st, mood: st.air ? "happy" : "hi", blink: idleBlink(t, i + 3), ly: -4 });
      });
    }

    /* 2 · the phone */
    if (t >= A0 - 0.4 && t < T.gridIn + 0.6) {
      const a = E.outQuint(prog(t, A0 - 0.3, A0 + 0.5)), b = E.inOutCubic(prog(t, T.gridIn - 0.35, T.gridIn + 0.3));
      const p = L.phone;
      const cy = p.cy + (1 - a) * H * 0.8 - b * H * 0.9;
      // each agent change gives the phone a small nudge
      let k = 0;
      for (let i = 1; i < 6; i++) if (t >= at(i) - 0.1) k = i;
      const nudge = k ? 0.025 * wob(t, at(k) + 0.25, 2.6, 6) : 0;
      const s = p.s * (1 + nudge);
      ph.el.style.transform = `translate(${(p.cx - (ph.w / 2) * s).toFixed(2)}px,${(cy - (ph.h / 2) * s).toFixed(2)}px) scale(${s.toFixed(4)})`;
      // screens slide sideways from one agent to the next
      screens.forEach((sc, i) => {
        const inP = i ? E.inOutCubic(prog(t, at(i) - 0.1, at(i) + 0.4)) : 1;
        const outP = i < 5 ? E.inOutCubic(prog(t, at(i + 1) - 0.1, at(i + 1) + 0.4)) : 0;
        const x = (1 - inP) * 386 - outP * 386;
        show(sc, inP > 0 && outP < 1);
        sc.style.transform = `translateX(${x.toFixed(2)}px)`;
      });
      setItems(t);

      const es = E.outBack(prog(t, A0 + 0.1, A0 + 0.5), 1.6) * (1 - E.inBack(prog(t, T.gridIn - 0.4, T.gridIn - 0.1), 1.4));
      show(eyebrow, es > 0.01);
      const ex = V ? W / 2 - M.eyeW / 2 : L.eyebrow.x;
      eyebrow.style.transform = `translate(${ex}px,${L.eyebrow.y}px) scale(${es.toFixed(4)})`;
      eyebrow.style.transformOrigin = V ? "50% 50%" : "0 50%";
      AG.forEach((ag, i) => {
        const tin = at(i) + 0.15, tout = i < 5 ? at(i + 1) - 0.42 : T.gridIn - 0.4;
        names[i].words.forEach((w, j) => wordState(w, t, tin + j * 0.06, tout + j * 0.02));
        lines[i].words.forEach((w, j) => wordState(w, t, tin + 0.25 + j * 0.04, tout + 0.03));
        // the agent itself pops up beside the phone and reacts to its own reply
        const c = whos[i];
        const sc = popIn(t, tin + 0.1, 0.45, 2.2) * (1 - E.inBack(prog(t, tout, tout + 0.3)));
        if (sc <= 0.001) return c.hide();
        const s5i = S(i);
        const st = merge(hop(t, s5i.card + 0.1, 0.34, L.who.size * 0.25), ag.after ? hop(t, s5i.after + 0.05, 0.3, L.who.size * 0.2) : { dy: 0, sx: 1, sy: 1, air: false });
        let mood = t < s5i.ty ? "hi" : t < s5i.card ? "thinking" : "happy";
        if (t > s5i.card + 0.8 && !st.air) mood = "hi";
        const lk = V ? [-5, -4] : [-6, -2];
        c.set({ x: L.who.x, y: L.who.y, size: L.who.size, scale: sc, rot: (1 - Math.min(sc, 1)) * 15, ...st, mood, lx: lk[0], ly: lk[1], blink: idleBlink(t, i + 9) });
      });
    }

    /* 3 · all six */
    if (t >= T.gridIn && t < T.mergeEnd) {
      // out in order: the words lift away line by line, the swash rolls back, the crew pops away, then the white wipe
      diff.words.forEach((w, i) => wordState(w, t, [T.diff, T.diff + 0.12, T.one, T.one + 0.12][i], T.s5Out + (i < 2 ? 0 : 0.1) + (i % 2) * 0.05, 0.5));
      oneSwash.set(E.inOutCubic(prog(t, T.one + 0.45, T.one + 0.8)) * (1 - E.inOutCubic(prog(t, T.s5Out - 0.05, T.s5Out + 0.2))));
      const g = L.grid;
      crew.forEach(({ c, tag, i }) => {
        const col = i % g.cols, rw = Math.floor(i / g.cols);
        const x = g.x0 + col * g.dx, y = g.y0 + rw * g.dy;
        const sc = popIn(t, T.gridIn + 0.25 + i * 0.08, 0.42, 2.2) * (1 - E.inBack(prog(t, T.s5Out + 0.05 + i * 0.03, T.s5Out + 0.35 + i * 0.03), 1.4));
        if (sc <= 0.001) { c.hide(); show(tag, false); return; }
        const st = hop(t, T.one + 0.5 + i * 0.05, 0.34, g.size * 0.3);
        c.set({ x, y, size: g.size, scale: sc, ...st, mood: st.air ? "happy" : "hi", blink: idleBlink(t, i + 15), ly: -2 });
        show(tag, true);
        tag.style.transform = `translate(${(x - M.tagW[i] / 2).toFixed(1)}px,${y + 14}px) scale(${Math.min(sc, 1).toFixed(3)})`;
      });
    }

    /* 5 · lockup */
    if (t >= T.s5Out) {
      const lc = L.lock;
      const fall = E.inCubic(prog(t, T.s5Out + 0.5, T.mergeEnd));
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
      if (t >= T.s5Out + 0.5) mimo5.set({ x, y, size, ...st2, mood: md, lx: l[0], ly: l[1], blink: blinkAt(t, T.mergeEnd + 1.6) + blinkAt(t, T.end - 0.5) });
      else mimo5.hide();
      wordmark.box.style.left = W / 2 - total / 2 + lc.size * 0.7 + gap + "px";
      wordmark.box.style.top = lc.wordY - M.wordH * 0.5 + "px";
      wordmark.words.forEach((w, i) => wordState(w, t, T.word + i * 0.08, null, 0.5));
      tagline.words.forEach((w, i) => wordState(w, t, T.tagline + i * 0.1, null));
      const cs = popIn(t, T.chip, 0.45, 2);
      show(chip, cs > 0.01);
      chip.style.transform = `translate(${W / 2 - M.chipW / 2}px,${lc.chipY}px) scale(${cs})`;
    }
  }

  K.start(render, measure);
})();
