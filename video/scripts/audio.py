"""Sound design and music for the MIMO spot, synthesised from scratch (numpy only).

    python3 video/scripts/audio.py video/out/cues.json video/out/soundtrack.wav

cues.json is exported by render.mjs from timeline.js, so every sound lands on the frame it belongs to.
Music: 120 BPM in F major (F, Dm, Bb, C), a marimba-like motif, soft kick, hats and a round bass.
"""
import json
import math
import sys
import wave

import numpy as np

SR = 48000
data = json.load(open(sys.argv[1]))
T, CUES = data["T"], data["cues"]
END = T["end"] + 0.6
N = int(END * SR)
music = np.zeros((2, N))
sfx = np.zeros((2, N))
rng = np.random.default_rng(7)
BEAT = 0.5


def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12)


F5 = mtof(77)


def note(n, base=F5):
    return base * 2 ** (n / 12)


def tt(d):
    return np.arange(int(d * SR)) / SR


def add(bus, t0, sig, pan=0.0, gain=1.0):
    i = int(round(t0 * SR))
    if i >= N or i < 0:
        return
    sig = sig[: N - i] * gain
    a = (pan + 1) * math.pi / 4
    bus[0, i : i + len(sig)] += sig * math.cos(a) * math.sqrt(2)
    bus[1, i : i + len(sig)] += sig * math.sin(a) * math.sqrt(2)


def osc(freq_t):
    """Sine with a time-varying frequency (array)."""
    return np.sin(2 * np.pi * np.cumsum(freq_t) / SR)


def bandsweep(x, lo, hi):
    """Overlap-add FFT band-pass whose band moves over time. lo/hi: arrays per sample (Hz)."""
    n, hopn = 1024, 256
    win = np.hanning(n)
    out = np.zeros(len(x) + n)
    norm = np.zeros(len(x) + n)
    freqs = np.fft.rfftfreq(n, 1 / SR)
    xp = np.concatenate([x, np.zeros(n)])
    for s in range(0, len(x), hopn):
        seg = xp[s : s + n] * win
        c = min(s + n // 2, len(x) - 1)
        l, h = lo[c], hi[c]
        mask = 1 / (1 + ((freqs - (l + h) / 2) / max(1.0, (h - l) / 2)) ** 4)
        out[s : s + n] += np.fft.irfft(np.fft.rfft(seg) * mask, n) * win
        norm[s : s + n] += win**2
    return (out / np.maximum(norm, 1e-3))[: len(x)]


def env_ad(t, a=0.004, d=8.0):
    return (1 - np.exp(-t / a)) * np.exp(-t * d)


# ---------------- instruments ----------------
def mallet(f, dur=0.9, bright=2.2, decay=5.5):
    t = tt(dur)
    I = bright * np.exp(-t * 16)
    s = np.sin(2 * np.pi * f * t + I * np.sin(2 * np.pi * f * 3.0 * t))
    s += 0.22 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 26)
    return s * env_ad(t, 0.002, decay)


def bell(f, dur=1.6):
    t = tt(dur)
    I = 2.4 * np.exp(-t * 4)
    s = np.sin(2 * np.pi * f * t + I * np.sin(2 * np.pi * f * 3.51 * t))
    return s * env_ad(t, 0.002, 2.6)


def bass(f, dur=0.45):
    t = tt(dur)
    s = np.sin(2 * np.pi * f * t) + 0.45 * np.sin(4 * np.pi * f * t) + 0.18 * np.sin(6 * np.pi * f * t)
    return np.tanh(1.4 * s * env_ad(t, 0.006, 4.5)) * (1 - np.exp(-(dur - t) / 0.02))


def kick(gain=1.0, low=46):
    t = tt(0.45)
    f = low + 120 * np.exp(-t * 30)
    s = osc(f) * np.exp(-t * 7.5)
    s[: int(0.003 * SR)] += rng.normal(0, 0.4, int(0.003 * SR))
    return np.tanh(1.6 * s) * gain


def hat(gain=1.0):
    t = tt(0.07)
    n = rng.normal(0, 1, len(t))
    n = n - np.convolve(n, np.ones(6) / 6, "same")
    return n * np.exp(-t * 70) * 0.5 * gain


def snap():
    t = tt(0.18)
    n = rng.normal(0, 1, len(t))
    b = bandsweep(n, np.full(len(t), 1200.0), np.full(len(t), 3400.0))
    return (b * np.exp(-t * 26) * 1.4 + 0.5 * np.sin(2 * np.pi * 185 * t) * np.exp(-t * 30))


def pad(freqs, dur, attack=0.6, release=0.8):
    t = tt(dur)
    s = np.zeros(len(t))
    for f in freqs:
        for d in (-0.0018, 0.0018):
            s += np.sin(2 * np.pi * f * (1 + d) * t) + 0.18 * np.sin(4 * np.pi * f * (1 + d) * t)
    e = np.minimum(1, t / attack) * np.minimum(1, (dur - t) / release)
    return s / (2 * len(freqs)) * np.clip(e, 0, 1) * (1 + 0.08 * np.sin(2 * np.pi * 0.7 * t))


# ---------------- sound effects ----------------
def noise(d):
    return rng.normal(0, 1, int(d * SR))


def fx_blip(n=0):
    t = tt(0.07)
    f = 1350 * 2 ** (n / 24) * (1 + 0.18 * (1 - np.exp(-t * 60)))
    return osc(f) * env_ad(t, 0.001, 55) * 0.5


def fx_tick():
    t = tt(0.02)
    return (np.sin(2 * np.pi * 2700 * t) + 0.4 * rng.normal(0, 1, len(t))) * np.exp(-t * 320) * 0.5


def fx_whoosh(dur, d):
    n = noise(dur)
    u = np.linspace(0, 1, len(n))
    if d in ("out", "up"):
        c = 250 * (14 ** u)
    else:
        c = 3500 * (14 ** -u)
    b = bandsweep(n, c * 0.55, c * 1.6)
    e = np.sin(np.pi * np.clip(u / 0.7, 0, 1) * 0.5) ** 1.6 * np.clip((1 - u) / 0.3, 0, 1)
    return b * e * 0.9


def fx_swish(dur):
    n = noise(dur)
    u = np.linspace(0, 1, len(n))
    c = 1800 * (3 ** u)
    return bandsweep(n, c * 0.6, c * 1.5) * np.sin(np.pi * u) ** 1.2 * 0.45


def fx_thump(gain=1.0):
    t = tt(0.5)
    s = osc(36 + 70 * np.exp(-t * 22)) * np.exp(-t * 6)
    return np.tanh(1.8 * s) * 0.9 * gain


def fx_word(n):
    return mallet(note(n - 12), 0.35, bright=0.9, decay=11) * 0.4


def fx_pop(n):
    t = tt(0.22)
    f0 = note(n - 5)
    s = osc(f0 * (1 + 1.4 * np.exp(-t * 55))) * env_ad(t, 0.001, 20)
    s += 0.3 * mallet(note(n), 0.22, bright=1.2, decay=18)
    return s * 0.65


def fx_boing(n):
    t = tt(0.5)
    f0 = note(n - 26)
    f = f0 * (1 - 0.32 * np.exp(-t * 14)) * (1 + 0.07 * np.sin(2 * np.pi * 15 * t) * np.exp(-t * 6))
    ph = np.cumsum(f) / SR
    s = np.sin(2 * np.pi * ph) + 0.25 * (2 / np.pi) * np.arcsin(np.sin(4 * np.pi * ph))
    return s * env_ad(t, 0.004, 6.5) * 0.55


def fx_scribble(dur):
    n = noise(dur)
    u = np.arange(len(n)) / SR
    b = bandsweep(n, np.full(len(n), 1800.0), np.full(len(n), 5200.0))
    am = 0.35 + 0.65 * np.abs(np.sin(2 * np.pi * 13 * u)) ** 2
    return b * am * np.sin(np.pi * np.linspace(0, 1, len(n))) ** 0.5 * 0.7


def fx_ding(n):
    return bell(note(n), 1.4) * 0.35


def fx_key(seed):
    r = np.random.default_rng(seed)
    t = tt(0.03)
    n = r.normal(0, 1, len(t))
    n = n - np.convolve(n, np.ones(4) / 4, "same")
    return (n * np.exp(-t * 260) + 0.4 * np.sin(2 * np.pi * (1500 + 400 * r.random()) * t) * np.exp(-t * 500)) * (0.6 + 0.4 * r.random()) * 0.55


def fx_send():
    t = tt(0.16)
    f = 380 * (4 ** np.clip(t / 0.1, 0, 1))
    return osc(f) * env_ad(t, 0.002, 18) * 0.45 + fx_swish(0.16) * 0.4


def fx_swap():
    t = tt(0.2)
    f = np.where(t < 0.07, 260 + 900 * t / 0.07, 1160 - 500 * (t - 0.07) / 0.13)
    return osc(f) * env_ad(t, 0.002, 12) * 0.45


def fx_check(n):
    return mallet(note(n + 12), 0.2, bright=0.6, decay=20) * 0.3


def fx_riser(dur):
    n = noise(dur)
    u = np.linspace(0, 1, len(n))
    c = 200 * (30 ** u)
    s = bandsweep(n, c * 0.7, c * 1.4) * 0.8
    s += 0.35 * osc(110 * (8 ** u)) * u
    return s * u**2.2


def fx_impact():
    s = kick(1.2, low=40)
    chord = sum(mallet(mtof(m), 1.8, bright=1.6, decay=2.2) for m in (53, 57, 60, 65, 69))
    s = np.concatenate([s, np.zeros(len(chord) - len(s))]) + 0.35 * chord
    t = tt(len(s) / SR)
    s += bandsweep(rng.normal(0, 1, len(s)), np.full(len(s), 80.0), np.full(len(s), 900.0)) * np.exp(-t * 9) * 0.5
    return s * 0.85


def fx_chime():
    out = np.zeros(int(2.2 * SR))
    for i, m in enumerate((89, 93, 96, 101)):
        b = bell(mtof(m), 1.9) * 0.22
        k = int(i * 0.075 * SR)
        out[k : k + len(b)] += b[: len(out) - k]
    return out


# ---------------- music ----------------
CHORDS = [(65, 69, 72), (62, 65, 69), (58, 62, 65), (60, 64, 67)]  # F Dm Bb C
ROOTS = [41, 38, 34, 36]


def bar_of(t):
    return int((t - 2.0) // 2) % 4


def section(t):
    if t < 2.0:
        return "intro"
    if t < T["dive"]:
        return "full"
    if t < T["chatOut"]:
        return "light"
    if t < T["freeOut"]:
        return "full2"
    if t < T["mergeEnd"]:
        return "break"
    return "outro"


# intro pad, then pads under every section
add(music, 0.15, pad([mtof(m) for m in (53, 60, 65, 69)], 2.0, attack=0.9, release=0.25), gain=0.32)
t = 2.0
while t < T["mergeEnd"] - 0.01:
    ch = CHORDS[bar_of(t)]
    g = 0.16 if section(t) in ("full", "full2") else 0.22
    add(music, t, pad([mtof(m - 12) for m in ch], 2.05, attack=0.08, release=0.1), gain=g)
    t += 2.0
add(music, T["mergeEnd"], pad([mtof(m) for m in (41, 53, 60, 65, 69, 72)], END - T["mergeEnd"], attack=0.05, release=1.6), gain=0.32)

# drums, bass, motif
MOTIF = [(0, 2, 12), (1.5, 1, 12), (3, 0, 24), (4, 2, 12), (5.5, 1, 12), (6, 0, 24), (7, 1, 12)]  # (eighth, chord tone, transpose)
beat = 2.0
while beat < T["mergeEnd"]:
    sec = section(beat)
    k = int(round((beat - 2.0) / BEAT))
    in_bar = k % 4
    if sec in ("full", "full2"):
        add(music, beat, kick(), gain=0.75)
        if in_bar in (1, 3):
            add(music, beat, snap(), gain=0.28, pan=0.1)
        for e in (0, 0.5):
            add(music, beat + e * BEAT, hat(0.9 if e else 0.5), pan=-0.25, gain=0.32)
    elif sec == "light":
        if in_bar == 0 and beat >= T["irisEnd"]:
            add(music, beat, kick(0.7), gain=0.6)
        if beat >= T["irisEnd"]:
            add(music, beat + 0.25, hat(0.7), pan=-0.25, gain=0.35)
    if sec in ("full", "full2", "light") and beat >= (T["irisEnd"] if sec == "light" else 0):
        root = mtof(ROOTS[bar_of(beat)])
        for e in (0, 0.75) if in_bar % 2 == 0 else (0.5,):
            add(music, beat + e * BEAT, bass(root * 2, 0.4), gain=0.42 if sec != "light" else 0.3)
    beat += BEAT

bar = 2.0
while bar < T["freeOut"] - 0.01:
    sec = section(bar)
    ch = CHORDS[bar_of(bar)]
    if sec in ("full", "full2"):
        up = 12 if sec == "full2" else 0
        for (e, tone, tr) in MOTIF:
            add(music, bar + e * BEAT / 2, mallet(mtof(ch[tone] + tr - 12 + up), 0.6), pan=0.3 * math.sin(e), gain=0.2)
    elif sec == "light" and bar >= T["irisEnd"] - 0.01:
        for e in (0, 3):
            for m in ch:
                add(music, bar + e * BEAT / 2 * 2, mallet(mtof(m), 0.7, bright=1.0), gain=0.08)
    bar += 2.0
# outro: a gentle motif to close
for i, m in enumerate((77, 81, 84, 89)):
    add(music, T["finalHop"] - 0.5 + i * 0.25, mallet(mtof(m), 0.8), gain=0.16, pan=-0.3 + i * 0.2)

# ---------------- place sound effects ----------------
for c in CUES:
    s, t0, pan, g = c["sfx"], c["t"], c.get("pan", 0.0), c.get("gain", 1.0)
    n = c.get("note", 0)
    sig = {
        "blip": lambda: fx_blip(n),
        "tick": fx_tick,
        "whoosh": lambda: fx_whoosh(c.get("dur", 0.5), c.get("dir", "out")),
        "swish": lambda: fx_swish(c.get("dur", 0.35)),
        "thump": lambda: fx_thump(),
        "word": lambda: fx_word(n),
        "pop": lambda: fx_pop(n),
        "boing": lambda: fx_boing(n),
        "scribble": lambda: fx_scribble(c.get("dur", 0.3)),
        "ding": lambda: fx_ding(n),
        "key": lambda: fx_key(c.get("seed", 0)),
        "send": fx_send,
        "swap": fx_swap,
        "check": lambda: fx_check(n),
        "riser": lambda: fx_riser(c.get("dur", 0.7)),
        "impact": fx_impact,
        "chime": fx_chime,
    }[s]()
    # whooshes and risers lead into their moment
    lead = 0.0
    add(sfx, t0 - lead, sig, pan=pan, gain=g)

# ---------------- voice-over ----------------
# Clips from assets/vo (24 kHz mono, see voiceover.py) placed at the times timeline.js gives.
# The music ducks about 7 dB under the voice and the effects about 4 dB, with soft ramps, so the words sit on top.
vo = np.zeros(N)
duck = np.zeros(N)
vo_end = 0
for v in data.get("vo") or []:
    with wave.open(f"{data['voDir']}/{v['clip']}.wav") as w:
        sr = w.getframerate()
        x = np.frombuffer(w.readframes(w.getnframes()), "<i2") / 32768.0
    if sr != SR:  # exact band-limited resample by zero-padding the spectrum
        X = np.fft.rfft(x)
        n = int(round(len(x) * SR / sr))
        Y = np.zeros(n // 2 + 1, complex)
        Y[: len(X)] = X
        x = np.fft.irfft(Y, n) * (SR / sr)
    x = x / (np.sqrt(np.mean(x[np.abs(x) > 0.02] ** 2)) + 1e-9) * 0.2  # same speech level for every clip
    i = int(round(v["t"] * SR))
    i = max(i, vo_end + int(0.08 * SR))  # never let two lines overlap, whatever the take lengths
    seg = x[: max(0, N - i)]
    vo_end = i + len(seg)
    vo[i : i + len(seg)] += seg
    a, b = max(0, i - int(0.12 * SR)), min(N, i + len(seg) + int(0.1 * SR))
    duck[a:b] = 1.0
if np.any(duck):
    k = int(0.15 * SR)  # smooth the gate into ramps
    duck = np.convolve(duck, np.ones(k) / k, mode="same")
    music *= 1 - 0.55 * duck
    sfx *= 1 - 0.38 * duck

# ---------------- mix + master ----------------
mix = 0.55 * music + 0.9 * sfx
if np.any(vo):
    # put the voice on top of the bed: scale it against the bed's level, not the other way round
    bed_rms = np.sqrt(np.mean(mix ** 2)) + 1e-9
    mix = mix / bed_rms * 0.1 + vo[None, :] * 1.0
fade = np.ones(N)
k = int(0.5 * SR)
fade[-k:] = np.linspace(1, 0, k) ** 2
mix *= fade
mix /= np.max(np.abs(mix)) + 1e-9
drive = 0.9 if np.any(vo) else 1.5  # gentler saturation when a voice is in the mix
mix = np.tanh(drive * mix) / np.tanh(drive) * 0.95

with wave.open(sys.argv[2], "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((np.clip(mix.T, -1, 1) * 32767).astype("<i2").tobytes())
print("soundtrack", sys.argv[2], f"{N / SR:.2f}s")
