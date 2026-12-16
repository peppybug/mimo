# MIMO Easy

> AI without the learning curve.

MIMO Easy is an optional, simpler way to use MIMO for anyone who'd like it: people new to AI or technology, older people, beginners, and anyone who prefers a calmer interface.

It is **part of MIMO, not a separate product or app**. It is free on every plan, and people can switch back to the standard experience at any time. Accessibility basics are never a paid feature.

Work happens in two stages:
1. **Foundations before launch:** small, low-risk changes that ship now (16 December 2026).
2. **The full experience after launch:** it must not delay the launch.

---

## 1. Inventory before this work

| Area | Already there | Gap |
| --- | --- | --- |
| Keyboard | "Skip to content" link; visible focus outline (3px purple) on every control | — |
| Motion | Respects the device's reduced-motion setting; account option "Reduce motion" | — |
| Screen readers | Labelled buttons and fields; errors use `role="alert"`, status uses `role="status"` | A few small issues (fixed, see below) |
| Contrast | Design tokens chosen for WCAG AA; lime is used as a fill only | One line on the home page at 4.45:1 (fixed) |
| Text size | Browser zoom only | **No text size setting** |
| Onboarding | Chat welcome with 4 starters | Nothing for people new to AI; starters sent immediately, even when details were needed |
| Patient explanations | Moon crew style: "Patient and reassuring. Break big things into small steps" | Not the default for everyone; no plain-language rule |
| Safety | Persona: no consequential actions without confirmation; honesty rules | No rule against asking for passwords or codes; no scam guidance |
| Error messages | Plain and actionable in the chat, auth and Impact flows | — |
| Voice | Voice channel rules exist in the engine (spoken style, interruptions) | **Not operational.** There is no speech-to-text or text-to-speech, and the site labels Voice "Coming soon" |
| Memory | Not available; the persona says MIMO can't remember other conversations | Needed for remembered preferences in chat |
| Agents / actions | Engine with tool registry and risk levels; consequential actions need confirmation | No real external actions are available yet |
| AI model | Router and adapters built | **No model connected yet.** No real model has answered through the deployed system |

## 2. What shipped now (Stage 1)

1. **Text size:** Standard, Large (112.5%) or Larger (125%).
   - **How it works:** sizes are in rem, so text, spacing and controls scale together.
   - **Where it's applied:**
     - It's applied in `<head>` before the first paint, so the page never flashes at the wrong size.
     - It's remembered in the browser (`localStorage`).
     - For signed-in people it's also saved in `profiles.preferences.textSize`, so it follows them to other devices, and the account value wins.
   - **Where to change it:** Account → Settings, or `/accessibility/` (works signed out too).
   - **Code:** `src/lib/textSize.ts`, `src/components/ui/TextSizeControl.tsx` and `Providers.tsx` (`TextSizeSync`).
2. **Nav with bigger text:** the main nav switches to its menu button sooner, below 1280px at Large and below 1440px at Larger, so links never get squeezed (`globals.css`, `data-nav` hooks in `Nav.tsx`).
3. **The `/accessibility/` page** (linked in the footer):
   - the text size control;
   - a plain-language "How to ask MIMO for help" guide;
   - staying safe (passwords, codes, scams);
   - what works today, and known limits;
   - a feedback address;
   - "Coming after launch: MIMO Easy", clearly marked **In planning** ("None of this is available yet").
4. **Chat first screen:**
   - Three everyday starters: explain a letter, write to family, check a possible scam. These **fill in the message box** for the person to finish, instead of sending half a question. The letter and scam starters remind people to leave out account numbers, codes and passwords.
   - A collapsible "New to AI? How to ask MIMO" guide (shared text in `src/lib/guide.ts`).
5. **Persona** (`supabase/functions/_shared/ai/persona.ts`), applied to every model and channel:
   - plain words, short sentences, and a short explanation for any technical term;
   - never making people feel foolish;
   - numbered device steps, one action at a time, saying what they should see on screen;
   - keeping "simpler / shorter / more detail" for the rest of the conversation;
   - never asking for passwords, PINs, codes or card numbers, and what to do if someone shares one;
   - for scam questions: name the specific warning signs, say clearly that MIMO can't verify the message, and suggest checking through independently found contact details.

   A unit test covers this (`_tests/engine_test.ts`).

   **Deployed** on 16 December 2026 as chat function **version 4**, after a pre-deployment review:
   - The rules are additive. Style requests are stated never to override the Safety and Honesty rules.
   - Device steps are spoken one at a time on the voice channel, not as a list.
   - MIMO never says a message is "definitely safe", and doesn't repeat a code back.
   - Regression suites (all with the mock model, no paid calls) passed: unit 15/15, spend 17/17, chat 19/19, auth 40/40.
   - The deployed code matches the repository file by file.
   - The AI settings, tester access, caps, models and secrets are identical before and after.

   The rules haven't been seen by a real model yet, because none is connected.
6. **Fixes from automated (axe-core) checks:**
   - a `dl` structure on the home page;
   - a typing indicator's label;
   - one low-contrast line.

**Testing:**
- axe (WCAG 2.0/2.1 A and AA) is clean on 14 public pages, on `/accessibility/` at Larger, and on account Overview, Settings, My applications, Reviews and the chat.
- No horizontal overflow at Larger on iPhone SE, at 1024 and at 1280 across 15 public pages and the account and chat pages.
- The nav was checked at 3 sizes and 6 widths.
- The size control is keyboard-operable with the arrow keys, and the saved size survives a reload with no flash.
- The account sync was checked in a fresh browser.

## 3. Deliberately left for after launch

| Feature | Why later | Depends on |
| --- | --- | --- |
| Easy Mode (simplified chat layout, fewer settings) | A real design and UX project; risk of rushing it | Stable chat UI; user research with older and beginner users |
| Voice-first interaction | Voice isn't operational; we must not advertise it before it works | Speech-to-text and text-to-speech providers, latency work, cost limits, consent for audio |
| Multiple languages, spoken | Same as above; the site is English only | Voice; translation of UI strings |
| Remembered preferences in chat (detail level, "explain simply") | Needs memory, with user control | Memory feature and its privacy controls |
| Everyday tech guides (video calls, email photos, phone settings) | Good answers need a real model and checked device-specific content | Connected model; content review; maybe screenshots |
| Scam-check flows (paste a message, get a structured assessment) | Prompt rules exist; a dedicated flow needs testing with a real model | Connected model; evaluation set of real-world scam examples |
| Explanation detail setting | Cheap to build, but useless until a model answers | Connected model; one preference key plus one persona line |
| Independent accessibility audit and testing with real screen-reader users | Needs budget and people | — |

## 4. How MIMO Easy would fit the existing account and chat

There is **no second app**. Everything goes through what already exists:

- **One preference in the existing preferences column.** `profiles.preferences.experience = "standard" | "easy"`, next to `textSize`, `motion` and `mascotFollow`. Changing it is one switch in Settings and one in the chat header, "Easy Mode on/off", always visible so people can get back.
- **The same chat, a different layout.** `ChatApp` reads `experience`. Easy Mode would:
  - start at Large text (the person can change it);
  - hide the conversation sidebar behind a simple "Past conversations" button;
  - show the model name only on request;
  - use larger touch targets and one clear primary action ("Ask MIMO").

  The same data, API, limits and privacy rules apply.
- **The same AI engine.** `PersonaInput` gains `experience` and `detail` ("short", "normal", "step by step"). Easy Mode adds a few persona lines: one step at a time, check understanding, no unexplained jargon. Every rule already in place (honesty, no credential requests, confirmation before actions) stays.
- **Voice plugs into the existing voice channel.** The engine already has a `voice` channel with spoken-style rules. Once speech-to-text and text-to-speech work, Easy Mode gets one large "Talk to MIMO" button. It appears only when voice is really available.
- **Memory** (when it exists, with user control) stores only what the person allows, for example "prefers step-by-step explanations". It's visible and deletable in the account.
- **Plans:** Easy Mode and every accessibility feature are available on Free. Paid plans differ only in the usage limits that already exist.

## 5. Recommended order after launch

1. **Explanation detail setting** (small): one preference and one persona line, tested with the live model.
2. **Easy Mode v1**: the preference, the switch and the simplified chat layout. Test with 5 to 10 people new to AI, including older users, and iterate.
3. **Everyday help and scam check**: an evaluation set of common questions and real scam examples, persona tuning, and starters that link to those flows.
4. **Independent accessibility audit**, plus testing with screen-reader and low-vision users. Fix what comes up.
5. **Voice-first**: speech-to-text and text-to-speech with spending limits, the interrupt behaviour the engine already supports, and a clear microphone consent. Launch it only once it works reliably.
6. **Memory-backed preferences**, once memory ships with user controls.
7. **More languages**: UI translation first (Dutch), then spoken languages with voice.

## Things to verify

- The accessibility claims on `/accessibility/` come from automated checks and our own testing, not an independent audit (the page says so).
- Have the persona changes reviewed once a real model is connected. Check that answers are actually plainer and that scam answers name signs and say they can't verify the message.
