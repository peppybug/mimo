"use client";

import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { Creature } from "@/components/mascot/Creature";
import { useLaunch } from "@/components/ui/LaunchDialog";
import { CookieSettingsButton } from "@/components/consent/Consent";
import { Reveal } from "@/components/motion/Reveal";
import { SITE } from "@/lib/site";

const columns = [
  {
    title: "Product",
    links: [
      { href: "/#features", label: "Features" },
      { href: "/#about", label: "The crew" },
      { href: "/#pricing", label: "Pricing" },
      { href: "/changelog/", label: "Changelog" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about/", label: "About MIMO" },
      { href: "/support/", label: "Contact & support" },
      { href: "/support/#faq", label: "FAQ" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/privacy/", label: "Privacy Policy" },
      { href: "/terms/", label: "Terms of Service" },
      { href: "/cookies/", label: "Cookie Policy" },
    ],
  },
];
const linkCls =
  "inline-flex min-h-10 items-center rounded-lg font-semibold text-ink-2 transition-colors hover:text-purple-deep";

const socials = [
  {
    name: "X",
    d: "M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.77L17.75 3Zm-1.08 16.17h1.7L7.4 4.74H5.58l11.09 14.43Z",
  },
  {
    name: "Instagram",
    d: "M12 7.2a4.8 4.8 0 1 0 0 9.6 4.8 4.8 0 0 0 0-9.6Zm0 7.9a3.1 3.1 0 1 1 0-6.2 3.1 3.1 0 0 1 0 6.2Zm6.1-8.1a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0ZM12 3.6c2.7 0 3 0 4.1.06 1 .05 1.6.21 2 .36.5.19.84.42 1.2.78.36.36.6.7.78 1.2.15.4.3 1 .36 2C20.5 9 20.5 9.3 20.5 12s0 3-.06 4.1c-.05 1-.21 1.6-.36 2-.19.5-.42.84-.78 1.2-.36.36-.7.6-1.2.78-.4.15-1 .3-2 .36-1.1.05-1.4.06-4.1.06s-3 0-4.1-.06c-1-.05-1.6-.21-2-.36a3.3 3.3 0 0 1-1.2-.78 3.3 3.3 0 0 1-.78-1.2c-.15-.4-.3-1-.36-2C3.5 15 3.5 14.7 3.5 12s0-3 .06-4.1c.05-1 .21-1.6.36-2 .19-.5.42-.84.78-1.2.36-.36.7-.6 1.2-.78.4-.15 1-.3 2-.36C9 3.6 9.3 3.6 12 3.6ZM12 2C9.3 2 8.9 2 7.9 2.06c-1.07.05-1.8.22-2.43.46-.66.26-1.22.6-1.77 1.16-.56.55-.9 1.11-1.16 1.77-.24.64-.41 1.36-.46 2.43C2 8.9 2 9.3 2 12s0 3.1.06 4.1c.05 1.07.22 1.8.46 2.43.26.66.6 1.22 1.16 1.77.55.56 1.11.9 1.77 1.16.64.24 1.36.41 2.43.46C8.9 22 9.3 22 12 22s3.1 0 4.1-.06c1.07-.05 1.8-.22 2.43-.46a4.9 4.9 0 0 0 1.77-1.16c.56-.55.9-1.11 1.16-1.77.24-.64.41-1.36.46-2.43C22 15.1 22 14.7 22 12s0-3.1-.06-4.1c-.05-1.07-.22-1.8-.46-2.43a4.9 4.9 0 0 0-1.16-1.77 4.9 4.9 0 0 0-1.77-1.16c-.64-.24-1.36-.41-2.43-.46C15.1 2 14.7 2 12 2Z",
  },
  {
    name: "Discord",
    d: "M19.3 5.3A16.6 16.6 0 0 0 15.2 4l-.2.4c1.5.4 2.2.9 3 1.5a13.3 13.3 0 0 0-12 0c.8-.6 1.6-1.1 3-1.5L8.8 4a16.6 16.6 0 0 0-4.1 1.3C2.1 9.2 1.4 13 1.7 16.7a16.7 16.7 0 0 0 5 2.6l1.1-1.7a10 10 0 0 1-1.7-.8l.4-.3a11.9 11.9 0 0 0 11 0l.4.3c-.5.3-1.1.6-1.7.8l1.1 1.7a16.6 16.6 0 0 0 5-2.6c.4-4.3-.7-8-3-11.4ZM8.7 14.5c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Zm6.6 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Z",
  },
  {
    name: "GitHub",
    d: "M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.1-1.46-1.1-1.46-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.9 1.52 2.34 1.08 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.1.39-1.99 1.03-2.69-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.6 9.6 0 0 1 5 0c1.91-1.3 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.6 1.03 2.69 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.75c0 .27.18.58.69.48A10 10 0 0 0 12 2Z",
  },
];

export function Footer() {
  const launch = useLaunch();
  return (
    <footer className="overflow-hidden px-[max(5vw,16px)] pt-20 pb-8">
      <div className="mx-auto max-w-[1280px] xl:px-8">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-xs">
            <Logo />
            <p className="mt-4 text-ink-2">A friendlier way to use AI.</p>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-8 gap-y-8 sm:grid-cols-3 md:gap-x-14">
            {columns.map((c) => (
              <div key={c.title}>
                <p className="font-display text-[0.75rem] font-bold tracking-wide text-ink-3 uppercase">{c.title}</p>
                <ul className="mt-3 space-y-0.5">
                  {c.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className={linkCls}>
                        {l.label}
                      </Link>
                    </li>
                  ))}
                  {c.title === "Legal" && (
                    <li>
                      <CookieSettingsButton className={linkCls} />
                    </li>
                  )}
                </ul>
              </div>
            ))}
          </nav>
          <ul className="flex gap-2 lg:order-none" aria-label="MIMO on social media">
            {socials.map((s) => (
              <li key={s.name}>
                {s.name === "GitHub" ? (
                  <a
                    href={SITE.repo}
                    aria-label="MIMO on GitHub"
                    className="grid size-11 place-items-center rounded-full bg-lav text-ink transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-lime"
                  >
                    <svg viewBox="0 0 24 24" className="size-[18px]" fill="currentColor" aria-hidden>
                      <path d={s.d} />
                    </svg>
                  </a>
                ) : (
                <button
                  type="button"
                  onClick={() => launch("social")}
                  aria-label={`MIMO on ${s.name} (coming soon)`}
                  className="grid size-11 place-items-center rounded-full bg-lav text-ink transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-lime"
                >
                  <svg viewBox="0 0 24 24" className="size-[18px]" fill="currentColor" aria-hidden>
                    <path d={s.d} />
                  </svg>
                </button>
                )}
              </li>
            ))}
          </ul>
        </div>
        {/* Giant wordmark with two of the crew perched on it */}
        <Reveal kind="fade" className="relative mt-16 select-none">
        <div aria-hidden>
          <p className="text-center font-display text-[clamp(5rem,24vw,22rem)] leading-[0.8] font-extrabold tracking-[-0.06em] text-lav">mimo</p>
          <div className="absolute top-[-30%] right-[6%] w-[14%] min-w-14 rotate-6">
            <Creature id="mimo" mood="happy" label="" className="h-auto w-full" />
          </div>
          <div className="absolute top-[-6%] left-[10%] w-[10%] min-w-10 -rotate-12">
            <Creature id="pebble" label="" className="h-auto w-full" />
          </div>
        </div>
        </Reveal>
        <div className="mt-8 flex flex-col gap-2 text-sm text-ink-3 sm:flex-row sm:justify-between">
          <p>© 2026 MIMO. Made in the EU by {SITE.team}.</p>
          <a href={`mailto:${SITE.email}`} className="font-semibold hover:text-purple-deep">
            {SITE.email}
          </a>
        </div>
      </div>
    </footer>
  );
}
