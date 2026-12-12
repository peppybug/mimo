// The single source of truth for timing. 120 BPM: one beat = 0.5 s, one bar = 2 s.
// ad.js animates from these times; render.mjs exports them (plus CUES) for audio.py,
// so the picture and the sound can't drift apart.
(function () {
  const T = {
    end: 23.5,
    // 1 · hook: eyes
    blink1: 0.4, lookR: 0.75, lookL: 1.1, lookC: 1.4, blink2: 1.42,
    // 2 · pull back + title
    pullStart: 1.45, pullEnd: 2.0,
    w1: 2.0, w2: 2.5, w3: 3.0, swash: 3.1, w4: 3.5, hop1: 3.5,
    // 3 · the crew
    titleOut: 4.0, crewText1: 4.25, crewText2: 4.5,
    pebble: 4.75, flick: 5.0, moon: 5.25, boot: 5.5,
    scribble: 6.2, lotOf: 6.55, crewHop1: 7.0, crewHop2: 7.5,
    // 4 · dive into the chat
    dive: 8.0, iris: 8.55, irisEnd: 9.0,
    caption1: 9.0, type1: 9.1, send1: 9.8, think1: 9.95, reply1: 10.5,
    type2: 11.35, send2: 12.0, caption2: 12.0, swapOut: 12.1, swapIn: 12.3, think2: 12.45, reply2: 12.95,
    flickHop1: 13.25, chatOut: 13.75,
    // 5 · the universe
    pops: 14.0, popStep: 0.115, free1: 16.0, swash2: 16.1, free2: 16.25, noCard: 16.75,
    ripple1: 16.5, ripple2: 17.0, ripple3: 17.5,
    // 6 · line-up and lockup
    freeOut: 18.0, row: 18.05, blinkWave: 19.0, merge: 19.45, mergeEnd: 20.0,
    word: 20.5, tagline: 21.0, url: 21.4, finalHop: 22.0, wink: 22.7,
  };
  // Voice-over cut (?vo=1): a 6 s (3-bar) hold in the crew scene, before the dive, makes room
  // for "Need to focus? … Feeling creative? …". Everything after it shifts by HOLD, so beats stay on the grid.
  const VO_MODE = new URLSearchParams(location.search).has("vo");
  const VO = [];
  if (VO_MODE) {
    const at = 7.95, HOLD = 6;
    for (const k in T) if (k !== "popStep" && T[k] >= at) T[k] += HOLD;
    Object.assign(T, {
      holdStart: at, holdEnd: at + HOLD,
      spot1: 8.0, pebbleHop: 10.0, spot2: 10.85, flickSpin: 11.5, flickHop: 12.5, flickHop2: 13.0, spotEnd: 13.45,
    });
    // Each clip starts at t (s). Lines sit on the picture that says or shows the same thing.
    const vo = (t, clip) => VO.push({ t: +t.toFixed(3), clip });
    vo(2.02, "meet");            // title words rise
    vo(4.05, "one");             // Mimo alone, before the crew pops in
    vo(6.4, "lot");              // "lot" lands on the scribble → "lot of"
    vo(8.1, "focus");            // spotlight on Pebble (Focused)
    vo(9.4, "focusA");
    vo(11.0, "creative");        // spotlight on Flick (Playful)
    vo(12.3, "creativeA");
    vo(T.caption1, "ask");       // caption "Ask anything."
    vo(T.caption2, "vibe");      // caption "Pick a vibe."
    vo(T.word - 0.05, "mimo");   // wordmark types in
    vo(T.tagline, "your");       // tagline "Your AI, your way."
    vo(T.tagline + 0.85, "way");
  }

  const MSG1 = "Plan my week";
  const MSG2 = "Make it fun";
  const CHAR = 0.05;

  // Sound cues. pan: -1 left … 1 right. note: semitones above F5.
  const C = [];
  const cue = (t, sfx, o = {}) => C.push({ t: +t.toFixed(4), sfx, ...o });

  cue(T.blink1, "blip");
  cue(T.lookR, "tick", { pan: 0.4 });
  cue(T.lookL, "tick", { pan: -0.4 });
  cue(T.blink2, "blip");
  cue(T.pullStart, "whoosh", { dur: 0.6, dir: "out" });
  cue(T.pullEnd, "thump");
  [T.w1, T.w2, T.w3, T.w4].forEach((t, i) => cue(t, "word", { note: [0, 4, 7, 12][i] }));
  cue(T.swash, "swish", { dur: 0.35 });
  cue(T.hop1 + 0.4, "boing", { note: 0 });

  cue(T.titleOut, "whoosh", { dur: 0.4, dir: "up" });
  cue(T.crewText1, "word", { note: 7 });
  cue(T.crewText2, "word", { note: 9 });
  [[T.pebble, -0.6, 0], [T.flick, -0.5, 4], [T.moon, 0.6, 7], [T.boot, 0.5, 12]].forEach(([t, pan, note]) => cue(t, "pop", { pan, note }));
  cue(T.scribble, "scribble", { dur: 0.3 });
  cue(T.lotOf, "ding", { note: 12 });
  [T.crewHop1, T.crewHop2].forEach((t, i) => cue(t + 0.4, "boing", { note: i * 5, gain: 0.8 }));

  if (VO_MODE) {
    cue(T.spot1, "whoosh", { dur: 0.3, dir: "up", gain: 0.5 });
    cue(T.spot1 + 0.05, "pop", { note: 0, pan: -0.4, gain: 0.6 });
    cue(T.pebbleHop + 0.4, "boing", { note: 0, pan: -0.4, gain: 0.7 });
    cue(T.spot2, "whoosh", { dur: 0.3, dir: "up", gain: 0.5 });
    cue(T.spot2 + 0.05, "pop", { note: 7, pan: -0.7, gain: 0.6 });
    cue(T.flickSpin, "swish", { dur: 0.35, gain: 0.6 });
    [T.flickHop, T.flickHop2].forEach((t, i) => cue(t + 0.4, "boing", { note: 7 + i * 5, pan: -0.7, gain: 0.7 }));
  }

  cue(T.dive, "whoosh", { dur: 0.6, dir: "in" });
  cue(T.iris, "thump", { gain: 0.8 });
  cue(T.caption1, "word", { note: 4, gain: 0.6 });
  for (let i = 0; i < MSG1.length; i++) if (MSG1[i] !== " ") cue(T.type1 + i * CHAR, "key", { seed: i });
  cue(T.send1, "send");
  cue(T.reply1, "pop", { note: 7, gain: 0.7 });
  [0, 1, 2].forEach((i) => cue(T.reply1 + 0.1 + i * 0.15, "check", { note: i * 2 }));
  for (let i = 0; i < MSG2.length; i++) if (MSG2[i] !== " ") cue(T.type2 + i * CHAR, "key", { seed: 40 + i });
  cue(T.send2, "send");
  cue(T.caption2, "word", { note: 9, gain: 0.6 });
  cue(T.swapOut, "swap");
  cue(T.swapIn, "pop", { note: 12, pan: -0.3 });
  cue(T.reply2, "pop", { note: 9, gain: 0.7 });
  cue(T.flickHop1 + 0.4, "boing", { note: 7, gain: 0.8 });
  cue(T.chatOut, "whoosh", { dur: 0.45, dir: "down" });

  const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31];
  for (let i = 0; i < 14; i++) cue(T.pops + i * T.popStep, "pop", { note: scale[i], pan: ((i * 7) % 14) / 7 - 1, gain: 0.75 });
  cue(T.free1, "word", { note: 0 });
  cue(T.swash2, "swish", { dur: 0.35 });
  cue(T.free2, "word", { note: 7 });
  cue(T.noCard, "word", { note: 12, gain: 0.5 });
  [T.ripple1, T.ripple2, T.ripple3].forEach((t, i) => cue(t + 0.45, "boing", { note: [0, 4, 7][i], gain: 0.55 }));

  cue(T.freeOut, "whoosh", { dur: 0.7, dir: "up" });
  for (let i = 0; i < 14; i++) cue(T.blinkWave + i * 0.025, "blip", { gain: 0.25, pan: i / 6.5 - 1, note: i });
  cue(T.merge - 0.25, "riser", { dur: T.mergeEnd - T.merge + 0.25 });
  cue(T.mergeEnd, "impact");
  for (let i = 0; i < 4; i++) cue(T.word + i * 0.08, "key", { seed: 90 + i, gain: 1.4 });
  cue(T.tagline, "word", { note: 4, gain: 0.5 });
  cue(T.url, "pop", { note: 12, gain: 0.6 });
  cue(T.finalHop + 0.4, "chime");
  cue(T.wink, "blip", { gain: 0.6 });

  window.TIMELINE = { T, MSG1, MSG2, CHAR, VO_MODE };
  window.VO = VO;
  window.CUES = C;
})();
