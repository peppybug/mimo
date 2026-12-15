// Renders the spot frame by frame with headless Chromium and encodes it with FFmpeg.
//
//   node video/scripts/render.mjs                      # full 9:16 render → video/out/
//   node video/scripts/render.mjs --format 16x9        # 16:9 version
//   node video/scripts/render.mjs --format 16x9 --vo   # 16:9 with the voice-over (29.5 s cut)
//   node video/scripts/render.mjs --stills 0,2.5,9.6   # preview PNGs only
//   node video/scripts/render.mjs --spot labs --format 16x9   # a newer spot from spots/ (luxury, labs, launch, slop, devices, agents, intro)
//   node video/scripts/render.mjs --audio-only         # just rebuild the soundtrack
//
// Every frame is drawn by window.renderFrame(t) in ad.html, so the output is deterministic.
import { createRequire } from "node:module";
// Playwright is used from the environment (or a local install); it is not a site dependency.
const { chromium } = createRequire(import.meta.url)("playwright");
import { spawn, execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, unlinkSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, all) => (v.startsWith("--") ? [...a, [v.slice(2), all[i + 1]?.startsWith("--") || all[i + 1] == null ? true : all[i + 1]]] : a), []));
const format = args.format === "16x9" ? "16x9" : "9x16";
const fps = Number(args.fps ?? 60);
const workers = Number(args.workers ?? 4);
const outDir = join(root, "out");
mkdirSync(outDir, { recursive: true });
const vo = Boolean(args.vo);
// --spot luxury|labs renders spots/<name>.js through spot.html; without it, the original launch spot (ad.html)
const spot = typeof args.spot === "string" ? args.spot : null;
const name = `${spot ? spot + "-" : ""}${format}${vo ? "-vo" : ""}`;
const url = spot
  ? `file://${join(root, "spot.html")}?spot=${spot}&format=${format}`
  : `file://${join(root, "ad.html")}?format=${format}${vo ? "&vo=1" : ""}`;

const browser = await chromium.launch();
async function page() {
  const p = await browser.newPage();
  await p.goto(url);
  const { W, H } = await p.evaluate(async () => (await window.READY, window.FORMAT));
  await p.setViewportSize({ width: W, height: H });
  await p.evaluate(() => window.READY);
  return p;
}

if (args.stills) {
  const p = await page();
  for (const t of String(args.stills).split(",").map(Number)) {
    await p.evaluate((t) => window.renderFrame(t), t);
    const file = join(outDir, `still-${name}-${t.toFixed(2)}.png`);
    await p.screenshot({ path: file });
    console.log(file);
  }
  await browser.close();
  process.exit(0);
}

// Export the timeline for the sound design
const p0 = await page();
const { T, CUES, VO } = await p0.evaluate(() => ({ T: window.TIMELINE.T, CUES: window.CUES, VO: window.VO }));
const cuesFile = join(outDir, `cues-${name}.json`);
writeFileSync(cuesFile, JSON.stringify({ T, cues: CUES, vo: VO, voDir: join(root, "assets", "vo") }, null, 1));
await p0.close();
if (args["audio-only"]) {
  execFileSync("python3", [join(here, "audio.py"), cuesFile, join(outDir, `soundtrack-${name}.wav`)], { stdio: "inherit" });
  await browser.close();
  process.exit(0);
}

const total = Math.round(T.end * fps);
const per = Math.ceil(total / workers);
const t0 = Date.now();
let done = 0;
const segs = [];
await Promise.all(
  Array.from({ length: workers }, async (_, w) => {
    const from = w * per, to = Math.min(total, from + per);
    if (from >= to) return;
    const seg = join(outDir, `seg-${name}-${w}.mkv`);
    segs[w] = seg;
    const p = await page();
    const ff = spawn("ffmpeg", ["-y", "-v", "error", "-f", "image2pipe", "-framerate", String(fps), "-c:v", "png", "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-qp", "0", "-pix_fmt", "yuv444p", seg], { stdio: ["pipe", "inherit", "inherit"] });
    for (let f = from; f < to; f++) {
      await p.evaluate((t) => window.renderFrame(t), f / fps);
      const buf = await p.screenshot({ type: "png" });
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
      if (++done % 60 === 0) process.stdout.write(`\r${done}/${total} frames · ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    ff.stdin.end();
    await new Promise((r) => ff.on("close", r));
    await p.close();
  }),
);
await browser.close();
console.log(`\nframes done in ${((Date.now() - t0) / 1000).toFixed(0)}s`);

// Join segments, add the soundtrack, encode for social
const list = join(outDir, `segs-${name}.txt`);
writeFileSync(list, segs.filter(Boolean).map((s) => `file '${s}'`).join("\n"));
const audio = join(outDir, `soundtrack-${name}.wav`);
execFileSync("python3", [join(here, "audio.py"), cuesFile, audio], { stdio: "inherit" });
const final = join(outDir, spot ? `mimo-${name}.mp4` : `mimo-ad-${name}.mp4`);
execFileSync("ffmpeg", ["-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", list, "-i", audio,
  "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-profile:v", "high", "-pix_fmt", "yuv420p",
  "-r", String(fps), "-c:a", "aac", "-b:a", "256k", "-af", "loudnorm=I=-15:TP=-1.0:LRA=9", "-ar", "48000", "-shortest", "-movflags", "+faststart", final], { stdio: "inherit" });
for (const s of segs) if (s && existsSync(s)) unlinkSync(s);
unlinkSync(list);
console.log(final);
