"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { Button } from "@/components/ui/Button";
import { useLaunch } from "@/components/ui/LaunchDialog";
import { ScrollProgress } from "@/components/motion/Reveal";

const links = [
  { href: "/#features", label: "Features" },
  { href: "/#about", label: "The crew" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/about/", label: "About" },
  { href: "/support/", label: "Support" },
];
// The mobile menu has room for one more
const more = [{ href: "/changelog/", label: "Changelog" }];

export function Nav() {
  const launch = useLaunch();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const active = (href: string) => !href.includes("#") && path.replace(/\/$/, "") === href.replace(/\/$/, "");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onResize = () => window.innerWidth >= 1024 && setOpen(false);
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  const solid = scrolled || open;

  return (
    <header
      style={{ viewTransitionName: "site-header" }}
      className={`fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color] duration-300 ${
        solid ? "border-line bg-white/90 backdrop-blur-md" : "border-transparent bg-transparent"
      }`}
    >
      <nav aria-label="Main" className="mx-auto flex h-[72px] max-w-[1240px] items-center gap-6 px-[max(5vw,16px)] xl:px-0">
        <Logo />

        <ul className="ml-4 hidden items-center gap-0.5 lg:flex">
          {links.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={active(l.href) ? "page" : undefined}
                className="rounded-full px-3.5 py-2 text-[0.95rem] font-semibold text-ink-2 transition-colors hover:bg-lav hover:text-ink aria-[current=page]:bg-lav aria-[current=page]:text-ink"
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="ml-auto hidden items-center gap-2 lg:flex">
          <Button variant="ghost" onClick={() => launch("signin")}>
            Sign in
          </Button>
          <Button variant="lime" onClick={() => launch("start")}>Get started</Button>
        </div>

        <button
          type="button"
          className="ml-auto grid size-11 place-items-center rounded-full border-2 border-line bg-white text-ink lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X className="size-5" strokeWidth={2.25} /> : <Menu className="size-5" strokeWidth={2.25} />}
        </button>
      </nav>
      {!open && <ScrollProgress />}

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="h-[calc(100dvh-72px)] overflow-y-auto border-t border-line bg-white px-[max(5vw,16px)] pt-4 pb-10 lg:hidden"
          >
            <ul className="flex flex-col">
              {[...links, ...more].map((l, i) => (
                <motion.li
                  key={l.href}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.04 * i + 0.05, duration: 0.25 }}
                >
                  <Link
                    href={l.href}
                    onClick={() => setOpen(false)}
                    aria-current={active(l.href) ? "page" : undefined}
                    className="flex items-center justify-between border-b border-line py-3.5 font-display text-[clamp(1.4rem,6vw,1.75rem)] font-bold tracking-[-0.02em] text-ink aria-[current=page]:text-purple-deep"
                  >
                    {l.label}
                  </Link>
                </motion.li>
              ))}
            </ul>
            <div className="mt-8 grid gap-3">
              <Button
                size="lg"
                onClick={() => {
                  setOpen(false);
                  launch("start");
                }}
              >
                Get started — it&apos;s free
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => {
                  setOpen(false);
                  launch("signin");
                }}
              >
                Sign in
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
