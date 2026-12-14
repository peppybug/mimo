# MIMO

Landing page for **MIMO**, a free AI assistant with a little personality. Its mascots are a family of original abstract creatures: flat shapes with two mismatched ink eyes. The lead, Mimo, is a small head balanced on a bigger body.

![MIMO hero](docs/hero.png)

The site has the marketing pages, **free MIMO accounts** (sign-up, email confirmation, sign-in, password reset, dashboard, account deletion) on Supabase Auth, and **MIMO Chat** at `/chat/`, in private testing. Chat replies come from a Supabase Edge Function that keeps the model keys server-side and routes between providers. There is no billing: everyone is on MIMO Free. While the Supabase variables aren't set, account calls to action fall back to an honest "not open yet" dialog.

- **Accounts:** setup, security model and tests are in [docs/AUTH.md](docs/AUTH.md).
- **AI and chat:** how it works, how to switch it on (keys, deploy, testers), limits, costs and tests are in [docs/AI.md](docs/AI.md). The architecture and roadmap are in [docs/AI-ARCHITECTURE.md](docs/AI-ARCHITECTURE.md).

## Stack

- Next.js 16 (App Router, statically prerendered) and TypeScript
- Tailwind CSS v4: design tokens live in `src/app/globals.css` under `@theme`
- Motion (Framer Motion) for animation, Lucide for utility icons
- Fonts: Unbounded (display) and Figtree (body) via `next/font`
- Supabase (`@supabase/supabase-js`) for accounts; schema in `supabase/migrations/`, email templates in `supabase/templates/`

## Brand

| Token | Hex | Use |
|---|---|---|
| white | `#FFFFFF` | Main ground |
| lav | `#F5F0FF` | Alternate sections, panels |
| purple | `#A78BFA` | Mimo's body |
| purple-strong | `#8055E8` | Final CTA, strong moments |
| lime | `#C6FF00` | Primary buttons, Pebble's eyes, the final CTA band, highlights. Fill only, always with ink on top |
| ink | `#201633` | Text |

Mascot explorations are in `docs/`: `mascot-concepts.png` and `mascot-concepts-v3.png` (earlier directions) and `mascot-family-v4.png` (the 14-creature family the final crew was picked from).

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # static site in out/
npx serve out      # preview the build locally
npm run lint
```

## Deploy (GitHub Pages)

The site is a static export (`output: "export"` in `next.config.ts`), so it needs no server.
`.github/workflows/static.yml` builds it and publishes `out/` to GitHub Pages on every push to the default branch,
or when run manually from the Actions tab.

- Live at https://peppybug.github.io/mimo/
- The workflow passes the Pages sub-path (`/mimo`) to the build as `NEXT_PUBLIC_BASE_PATH`. On a custom domain it is empty automatically.
- Static export doesn't support Cache Components or Partial Prefetching, so both are off.
- In the repository's Settings → Pages, **Source** must be **GitHub Actions**.
- Accounts turn on when the repository variables `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (and optionally `NEXT_PUBLIC_AUTH_GOOGLE`) are set. See [docs/AUTH.md](docs/AUTH.md).

## Structure

```
src/
  app/                    home, /pricing, /labs, /life, /about, /support, /changelog, /privacy, /terms, /cookies, 404, sitemap, robots
                          /chat (MIMO Chat, testers only)
                          accounts: /signup, /signin, /forgot-password, /reset-password, /verify-email, /auth/confirm, /auth/callback, /account (dashboard: overview, chats, profile, plan, security, settings), /goodbye
  lib/supabase.ts         the browser Supabase client (public URL + publishable key only)
  lib/auth/               redirect validation and friendly error messages
  components/auth/        AuthProvider (session + profile), form UI, nav account menu, page components
  components/dashboard/   the signed-in dashboard: shell (guard, sidebar, mobile tab bar) and its sections
  lib/chat.ts             chat data in the browser: conversations, files, the reply stream
  components/chat/        the chat app and its Markdown/code rendering
supabase/
  migrations/             database schema (accounts, chat, usage, model registry)
  functions/chat/         the text channel (SSE); functions/_shared/mimo/ is the MIMO core (engine, tools, context,
                          store) shared by every channel; functions/_shared/ai/ is the provider-independent model layer
  lib/site.ts             contact email, team name, "last updated" date for the legal pages
  lib/changelog.ts        the public changelog: add an entry whenever something visible ships
  components/
    mascot/creatures.ts   shapes, colours, faces and profiles for all 14 creatures
    mascot/Creature.tsx   renders one creature: 4 moods, body squash/tilt/stretch, blink, eye tracking
    motion/Reveal.tsx     scroll motion: Reveal, Stagger/StaggerItem, Parallax
    consent/Consent.tsx   cookie notice + settings; useConsent().allows("analytics") gates anything optional
    ui/                   Button, Logo, LaunchDialog (placeholder flow for every CTA)
    site/                 Nav, Hero, Features, MeetMimo, FreeAI, FinalCta, Footer, Page (transitions + page hero),
                          LegalPage, Faq, ContactForm, Family (Peek, FamilyRow), LaunchButton, Shapes
```

### Motion

- Sections reveal as they scroll into view (`Reveal`, `Stagger`); the hero has a gentle parallax.
- Pages fade and rise on navigation with React's `<ViewTransition>` (`PageTransition` in each page, CSS in `globals.css`).
- Everything respects `prefers-reduced-motion`: movement is switched off and only fades remain.

### Cookies and contact

The site sets no tracking cookies; the only stored value is the visitor's consent choice (`mimo-consent` in local storage).
The contact form opens the visitor's mail app addressed to the email in `lib/site.ts`, because a static site has no server.

### The crew and the family

The **crew** are the five characters people meet every day in MIMO, one per personality:
Mimo (friendly, the lead and the logo), Pebble (focused), Flick (playful), Moon (calm) and Boot (go-getter).
The **extended family** (Nib, Wedge, Bean, Drip, Puddle, Lemon, Peanut, Scoop, Tofu) appear on the landing page.

```tsx
<Creature id="mimo" mood="thinking" />        // moods: hi | happy | thinking | surprised
<Creature id="pebble" mood="thinking" crop /> // crop: tight framing for avatars, icons and loaders
<Creature id="flick" track label="Flick" />   // track: eyes follow the pointer; label makes it an image with a name
<Creature id="boot" blink={false} label="" /> // decorative and static (label "" hides it from screen readers)
```

## Accessibility

- Text colour pairs meet WCAG AA contrast (ink on lime for the final CTA)
- Visible focus rings, a skip link, 44px touch targets, and a native `<dialog>` with focus trapping and Escape to close
- `prefers-reduced-motion` turns off bobbing, blinking, eye tracking, body squash and the CSS animations
