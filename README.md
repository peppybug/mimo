# MIMO

Landing page for **MIMO**, a free AI assistant with a little personality. Its mascot, Mimo, is an original character.

![MIMO hero](docs/hero.png)

This first milestone is the marketing site only. There is no chatbot, authentication or backend yet. Every call to action opens an honest "not open yet" dialog instead of a dead link or a fake sign-up form.

## Stack

- Next.js 16 (App Router, statically prerendered) and TypeScript
- Tailwind CSS v4: design tokens live in `src/app/globals.css` under `@theme`
- Motion (Framer Motion) for animation, Lucide for utility icons
- Fonts: Gabarito (display) and Figtree (body) via `next/font`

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
    mascot/Mimo.tsx       the SVG mascot: 8 expressions, blink, eye tracking, idle float
    ui/                   Button, Logo, LaunchDialog (placeholder flow for every CTA)
    site/                 Nav, Hero, Starfield, Features, MeetMimo, FreeAI, FinalCta, Footer, LegalPage
```

### Using Mimo

```tsx
<Mimo expression="thinking" />                 // hi | happy | wink | curious | thinking | surprised | sleepy | love
<Mimo expression="love" track={false} />       // no eye tracking
<Mimo expression="hi" float={false} shadow={false} label="" />  // static and decorative (hidden from screen readers)
```

## Accessibility

- Text colour pairs meet WCAG AA contrast (the lowest is about 5.8:1)
- Visible focus rings, a skip link, 44px touch targets, and a native `<dialog>` with focus trapping and Escape to close
- `prefers-reduced-motion` turns off floating, blinking, eye tracking, the orbiting moon and the CSS animations
