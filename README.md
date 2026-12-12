# MIMO

Landing page for **MIMO**, a free AI assistant with a little personality. Its mascot, Mimo, is an original character: a speech-bubble creature with a lime sprout.

![MIMO hero](docs/hero.png)

This first milestone is the marketing site only. There is no chatbot, authentication or backend yet. Every call to action opens an honest "not open yet" dialog instead of a dead link or a fake sign-up form.

## Stack

- Next.js 16 (App Router, statically prerendered) and TypeScript
- Tailwind CSS v4: design tokens live in `src/app/globals.css` under `@theme`
- Motion (Framer Motion) for animation, Lucide for utility icons
- Fonts: Unbounded (display) and Figtree (body) via `next/font`

## Brand

| Token | Hex | Use |
|---|---|---|
| white | `#FFFFFF` | Main ground |
| lav | `#F5F0FF` | Alternate sections, panels |
| purple | `#A78BFA` | Mimo's body |
| purple-strong | `#8055E8` | Final CTA, strong moments |
| lime | `#C6FF00` | Primary buttons, sprout, highlights. Fill only, always with ink on top |
| ink | `#201633` | Text |

The three mascot concepts explored before choosing Mimo are in `docs/mascot-concepts.png`.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
npm run lint
```

## Structure

```
src/
  app/                    layout, home page, /privacy, /terms, icon.svg
  components/
    mascot/Mimo.tsx       the SVG mascot: 8 expressions, 4 props, blink, eye tracking, sprout animations
    ui/                   Button, Logo, LaunchDialog (placeholder flow for every CTA)
    site/                 Nav, Hero, Shapes, Features, MeetMimo, FreeAI, FinalCta, Footer, LegalPage
```

### Using Mimo

```tsx
<Mimo expression="thinking" />                 // hi | happy | wink | curious | thinking | surprised | sleepy | love
<Mimo expression="love" prop="heart" />        // props: pencil | heart | tag | speed
<Mimo expression="thinking" />                 // the sprout spins: use as a loading indicator
<Mimo expression="hi" float={false} shadow={false} label="" />  // static and decorative (hidden from screen readers)
```

## Accessibility

- Text colour pairs meet WCAG AA contrast (the lowest is about 4.8:1, white on the purple CTA)
- Visible focus rings, a skip link, 44px touch targets, and a native `<dialog>` with focus trapping and Escape to close
- `prefers-reduced-motion` turns off bobbing, blinking, eye tracking, sprout animations and the CSS animations
