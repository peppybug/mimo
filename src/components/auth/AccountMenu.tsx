"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, LayoutGrid, LogOut, SlidersHorizontal, Sparkles, UserRound, MessageCircle } from "lucide-react";
import { nameFor, useAuth } from "@/components/auth/AuthProvider";
import { Creature } from "@/components/mascot/Creature";
import type { CreatureId } from "@/components/mascot/creatures";
import { Button, ButtonLink } from "@/components/ui/Button";
import { useLaunch } from "@/components/ui/LaunchDialog";
import { PLANS } from "@/lib/plans";


/** The signed-in person's crew member, in a lavender tile. */
export function Avatar({ className = "size-9" }: { className?: string }) {
  const { profile } = useAuth();
  return (
    <span className={`grid shrink-0 place-items-center rounded-xl bg-lav-2 ${className}`}>
      <Creature id={(profile?.avatar as CreatureId | null) ?? "mimo"} mood="happy" label="" className="h-[68%] w-auto" />
    </span>
  );
}

/** Desktop: Sign in / Get started when signed out; an avatar menu when signed in. */
export function NavAuth() {
  const { status } = useAuth();
  const launch = useLaunch();
  if (status === "unconfigured")
    return (
      <>
        <Button variant="ghost" onClick={() => launch("signin")}>
          Sign in
        </Button>
        <Button variant="lime" onClick={() => launch("start")}>
          Get started
        </Button>
      </>
    );
  // Keep the space while the session loads so the header doesn't jump
  if (status === "loading") return <span className="block h-12 w-[13.5rem]" aria-hidden />;
  if (status === "signedOut")
    return (
      <>
        <ButtonLink href="/signin/" variant="ghost">
          Sign in
        </ButtonLink>
        <ButtonLink href="/signup/" variant="lime">
          Get started
        </ButtonLink>
      </>
    );
  return <AccountMenu />;
}

function AccountMenu() {
  const { user, profile, signOut } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const name = nameFor(user, profile);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btn.current?.focus();
      }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        const items = [...(wrap.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])];
        const i = items.indexOf(document.activeElement as HTMLElement);
        items[(i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
        e.preventDefault();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    // focus the first item
    requestAnimationFrame(() => wrap.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus());
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function out() {
    setOpen(false);
    await signOut();
    router.push("/signin/?notice=signed-out");
  }

  const item = "flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left font-semibold text-ink-2 transition-colors hover:bg-lav hover:text-ink focus-visible:bg-lav focus-visible:text-ink focus-visible:outline-none";

  return (
    <div ref={wrap} className="relative">
      <button
        ref={btn}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((o) => !o)}
        className="flex h-12 items-center gap-2 rounded-full border-2 border-line bg-white py-1 pr-3 pl-1 transition-colors hover:border-lav-3 aria-expanded:border-lav-3"
        data-testid="account-menu"
      >
        <Avatar className="size-9 rounded-full" />
        <span className="max-w-[9rem] truncate font-display text-[0.875rem] font-semibold">{name}</span>
        <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            id={menuId}
            role="menu"
            aria-label="Account"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="absolute top-[calc(100%+8px)] right-0 w-72 origin-top-right rounded-3xl border-2 border-line bg-white p-2 shadow-[0_24px_60px_-24px_rgb(32_22_51/0.35)]"
          >
            <div className="flex items-center gap-3 px-3 pt-2 pb-3">
              <Avatar className="size-11" />
              <div className="min-w-0">
                <p className="truncate font-bold">{name}</p>
                <p className="truncate text-[0.875rem] text-ink-3">{user?.email}</p>
              </div>
            </div>
            <div className="border-t-2 border-line pt-2">
              <Link role="menuitem" href="/account/" className={item} onClick={() => setOpen(false)}>
                <LayoutGrid className="size-4" aria-hidden /> Dashboard
              </Link>
              {profile?.ai_access && (
                <Link role="menuitem" href="/chat/" className={item} onClick={() => setOpen(false)}>
                  <MessageCircle className="size-4" aria-hidden /> Chat with MIMO
                </Link>
              )}
              <Link role="menuitem" href="/account/profile/" className={item} onClick={() => setOpen(false)}>
                <UserRound className="size-4" aria-hidden /> My profile
              </Link>
              <Link role="menuitem" href="/account/plan/" className={item} onClick={() => setOpen(false)}>
                <Sparkles className="size-4" aria-hidden /> {PLANS[profile?.plan ?? "free"].name}
                <span className="ml-auto rounded-full bg-lime px-2 py-0.5 text-[0.6875rem] font-bold text-ink">Plan</span>
              </Link>
              <Link role="menuitem" href="/account/settings/" className={item} onClick={() => setOpen(false)}>
                <SlidersHorizontal className="size-4" aria-hidden /> Settings
              </Link>
              <button role="menuitem" type="button" className={item} onClick={out}>
                <LogOut className="size-4" aria-hidden /> Sign out
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Mobile menu footer: the same choices as big buttons. */
export function MobileAuth({ close }: { close: () => void }) {
  const { status, user, profile, signOut } = useAuth();
  const launch = useLaunch();
  const router = useRouter();
  if (status === "unconfigured")
    return (
      <>
        <Button size="lg" onClick={() => (close(), launch("start"))}>
          Get started — it&apos;s free
        </Button>
        <Button size="lg" variant="outline" onClick={() => (close(), launch("signin"))}>
          Sign in
        </Button>
      </>
    );
  if (status === "loading") return null;
  if (status === "signedOut")
    return (
      <>
        <ButtonLink href="/signup/" size="lg" onClick={close}>
          Get started — it&apos;s free
        </ButtonLink>
        <ButtonLink href="/signin/" size="lg" variant="outline" onClick={close}>
          Sign in
        </ButtonLink>
      </>
    );
  return (
    <>
      <div className="flex items-center gap-3 rounded-3xl bg-lav p-3">
        <Avatar className="size-12" />
        <div className="min-w-0">
          <p className="truncate font-bold">{nameFor(user, profile)}</p>
          <p className="truncate text-[0.875rem] text-ink-3">{user?.email}</p>
        </div>
      </div>
      {profile?.ai_access && (
        <ButtonLink href="/chat/" size="lg" variant="lime" onClick={close}>
          Chat with MIMO
        </ButtonLink>
      )}
      <ButtonLink href="/account/" size="lg" variant="ink" onClick={close}>
        Dashboard
      </ButtonLink>
      <Button
        size="lg"
        variant="outline"
        onClick={async () => {
          close();
          await signOut();
          router.push("/signin/?notice=signed-out");
        }}
      >
        Sign out
      </Button>
    </>
  );
}
