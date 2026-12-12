# MIMO launch spot: “Meet your new favorite AI.”

23.5 s · 9:16 (1080 × 1920) · 60 fps · 120 BPM (one beat = 0.5 s, one bar = 2 s)

## What we took from the reference (Grok Bot 1.0 launch film)

- Restraint: white space, one idea per shot and very little type, revealed word by word.
- The camera *dives into a character*: eyes fill the frame and that close-up becomes the transition.
- The product is shown, not explained: small UI moments (chat bubbles, typing) move the story along.
- The ending gathers every character into one row, collapses them into one mark and resolves to the logo lockup.

What we did **not** take: Grok's characters, logo, colours or layouts. Everything on screen is MIMO's own
creatures (exported straight from `src/components/mascot/creatures.ts`), fonts (Unbounded + Figtree, the site's own files)
and palette (white, lavender `#F5F0FF`, purple `#8055E8`, lime `#C6FF00`, ink `#201633`).

## Beats

| Time | Shot | Picture | Sound |
|---|---|---|---|
| 0.0–1.5 | **Hook: “Who's there?”** | Cold open on an extreme close-up: two huge mismatched eyes on a field of MIMO purple. They blink, glance right, glance left and look straight at us. | Silence, then a soft blink blip and two eye-flick ticks. An airy pad enters. |
| 1.5–2.0 | **Pull-back** | Fast, rotating zoom-out reveals the eyes belong to Mimo, standing on white. | Whoosh, landing on the downbeat. |
| 2.0–4.0 | **Title** | “Meet / your new / favorite / AI.” rises out of masks word by word, on the beat. A lime swash draws under “favorite”, as on the website. Mimo watches each word land, then hops. | The groove drops in: kick, hats, bass and a marimba motif. Boing on the hop. |
| 4.0–8.0 | **The crew** | Title exits. Mimo shrinks into a group shot as Pebble, Flick, Moon and Boot pop in one per beat, each with a personality tag. “A little personality.” Then a lime scribble crosses out *little* and **lot of** pops in. Everyone hops in sync. | Pitched pops climbing a scale. Pencil scribble, a “ding” and boings in time. |
| 8.0–9.0 | **Dive** | The camera dives into Mimo's purple body until it fills the screen, then an iris shrinks into Mimo's avatar in a chat. | Down-whoosh and a soft thump; the groove thins out. |
| 9.0–14.0 | **Product proof** | “Ask anything.” A message is typed: *Plan my week* → Mimo thinks → a tidy three-day plan ticks in. *Make it fun* → **Flick swaps in** for Mimo (“Pick a vibe.”) → “Done. Friday is now a dance party.” Flick hops. | Key clicks, send swooshes, checklist ticks and a swap “bwip”. |
| 14.0–18.0 | **The universe** | The chat falls away. All 14 creatures pop in around the screen, then “Free to / get started.” with a lime swash and “No credit card needed.” The creatures ripple-hop across the frame. | Full groove with the motif up an octave and 14 pops forming a melody. |
| 18.0–20.0 | **Line-up** | Text exits. Every creature flies into one neat row, blinks in a wave, then they all slurp into the middle and merge into Mimo. | Drums drop out. Swoosh, a blink ripple and a rising riser. |
| 20.0–23.5 | **Lockup** | Mimo lands and becomes the logo mark. The **mimo** wordmark types on beside it, then “Meet your new favorite AI.” and the lime site pill. Mimo hops, winks and blinks. | Impact chord, then a bell chime on the final hop. The pad rings out. |

## Motion principles

- **Every move is eased.** Nothing travels linearly. Pops use overshoot, landings use a damped squash-and-stretch jiggle,
  and camera moves use quintic in-outs.
- **Everything lands on the grid.** Visual events sit on beats or half-beats of the 120 BPM track. Visuals and audio
  read the same timeline, so they can't drift.
- **Characters act with their bodies**, exactly as on the site: they squash when happy, tilt when thinking and stretch when
  surprised, plus blinks and glances.
- **Type is minimal**: one line at a time, revealed through masks and never faded on as a slide.
- **No gradients, glows or 3D.** Flat colour and real shapes only.

## Formats

`ad.js` keeps every position and size in one `LAYOUTS` table keyed by format. 9:16 is the finished spot. A 16:9 version
is a second entry in that table (a first pass is included) rendered with `--format 16x9`.
