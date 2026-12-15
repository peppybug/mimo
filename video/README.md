# MIMO brand spots

| Spot | Length | Files |
| --- | --- | --- |
| **Meet your new favorite AI** (launch) | 23.5 s | `mimo-ad-9x16.mp4`, `mimo-ad-16x9.mp4`, `mimo-ad-16x9-vo.mp4` |
| **Intelligence shouldn't be a luxury** (pricing principle) | 20.5 s | `mimo-luxury-9x16.mp4`, `mimo-luxury-16x9.mp4` |
| **MIMO Labs: For the curious** | 19.5 s | `mimo-labs-9x16.mp4`, `mimo-labs-16x9.mp4` |
| **Almost here** (launch hype) | 20 s | `mimo-launch-9x16.mp4`, `mimo-launch-16x9.mp4` |
| **Not slop** (for AI sceptics) | 21.5 s | `mimo-slop-9x16.mp4`, `mimo-slop-16x9.mp4` |
| **Every screen** (laptop, phone, foldable, tablet) | 24.5 s | `mimo-devices-9x16.mp4`, `mimo-devices-16x9.mp4` |
| **MIMO Agents** (coming soon teaser) | 31 s | `mimo-agents-9x16.mp4`, `mimo-agents-16x9.mp4` |
| **Meet MIMO** (full brand introduction: every feature, Labs, plans, Business, Developers, privacy; launching 2027) | 73 s | `mimo-intro-9x16.mp4`, `mimo-intro-16x9.mp4` |

The two newest spots show no web address: they end on the wordmark and a "Coming soon" chip, so they stay right when the
site moves to its own domain.

The newer spots live in `spots/` and are rendered through `spot.html` with the shared toolkit `kit.js`
(easing, the real creatures, masked type). Each spot file holds its own timeline, sound cues, layouts for both formats
and its `render(t)`. Render one with `--spot`:

```bash
node video/scripts/render.mjs --spot luxury --format 16x9
```

```bash
node video/scripts/render.mjs --spot labs --stills 2.5,6.4,16.9
```

Preview a frame in a browser with `video/spot.html?spot=labs&t=6.4&format=16x9`.

## The launch spot

A 23.5 s ad for MIMO. Three cuts, all 60 fps: `mimo-ad-9x16.mp4` (1080×1920), `mimo-ad-16x9.mp4` (1920×1080), and
`mimo-ad-16x9-vo.mp4` (1920×1080, 29.5 s, with the voice-over).
The concept, the beat-by-beat storyboard and the motion rules are in [STORYBOARD.md](STORYBOARD.md).

There are no new dependencies. The spot is an HTML composition with a deterministic
`window.renderFrame(t)`. The pipeline is:

1. Playwright, which is already installed, screenshots each frame.
2. FFmpeg encodes the frames into a video.
3. A numpy script synthesises the soundtrack from the same timeline as the picture.

## Files

| File | What it is |
| --- | --- |
| `timeline.js` | The single source of truth: every beat time plus the sound cues (`window.CUES`). |
| `ad.js` | The composition: scenes, creatures, the chat UI and the lockup. `LAYOUTS.L9` holds the 9:16 layout and `LAYOUTS.L16` the 16:9 layout. |
| `ad.html` | Loads the brand fonts, `assets/creatures.js`, the timeline and the composition. |
| `assets/creatures.js` | Generated from the site's `src/components/mascot/creatures.ts`, so the mascots are the real ones. |
| `scripts/audio.py` | Music and sound effects, synthesised from `out/cues.json`. |
| `scripts/voiceover.py` | Generates the voice-over clips in `assets/vo/` with Kokoro-82M, an open, local voice model. The clips are committed, so rendering never needs it. |
| `scripts/render.mjs` | The renderer: 4 parallel Playwright workers feed FFmpeg, then it mixes the audio and muxes. |

## Commands

Run these from the repo root. Each one needs FFmpeg, Python 3 with numpy, and Node 22 or later.

```bash
node --experimental-strip-types video/scripts/export-creatures.mts   # after changing creatures.ts
```

```bash
node video/scripts/render.mjs --stills 0,4,9.6,16.5,21.5             # preview PNGs in video/out/
```

```bash
node video/scripts/render.mjs                                         # 9:16 → video/out/mimo-ad-9x16.mp4
```

```bash
node video/scripts/render.mjs --format 16x9                           # 16:9 → video/out/mimo-ad-16x9.mp4
```

```bash
node video/scripts/render.mjs --format 16x9 --vo                      # 16:9 with voice-over → video/out/mimo-ad-16x9-vo.mp4
```

```bash
node video/scripts/render.mjs --audio-only                            # just rebuild the soundtrack
```

To preview a single frame in a browser, open `video/ad.html?t=12.4`, or add `&format=16x9` for the wide layout.

To retime the spot, edit `timeline.js`. The picture and the sound both read from it, so they stay in sync.
To adjust the 16:9 framing, edit `LAYOUTS.L16` in `ad.js`.

## Voice-over cut

`--vo` (or `?vo=1` in the browser) turns on the voice-over version:
- A 6 s hold is added in the crew scene. Pebble gets the spotlight for "Need to focus?" and Flick for "Feeling creative?".
- Everything after the hold shifts by 6 s, which keeps it on the beat.
- The end tagline changes to the spoken line, "Your AI, your way."

The line timings are in `window.VO` in `timeline.js`. The music ducks under the voice automatically.
To change a line or the voice, edit `scripts/voiceover.py` and re-run it. The setup steps are at the top of that file.
