"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSelectedLayoutSegment } from "next/navigation";
import { motion } from "motion/react";
import { ClipboardCheck, HeartHandshake, LayoutGrid, LogOut, MessagesSquare, RotateCw, ShieldCheck, SlidersHorizontal, Sparkles, UserRound, type LucideIcon } from "lucide-react";
import { nameFor, useAuth } from "@/components/auth/AuthProvider";
import { Alert, NotConfigured } from "@/components/auth/ui";
import { Creature } from "@/components/mascot/Creature";
import { Button } from "@/components/ui/Button";
import { authCode } from "@/lib/auth/errors";
import { PLANS } from "@/lib/plans";
import { supabase } from "@/lib/supabase";
import { useImpactLinks } from "./ImpactLinks";
import { Tag, useAvatar, usePrefs } from "./ui";

type Item = { segment: string | null; href: string; label: string; short: string; icon: LucideIcon };

export const NAV: Item[] = [
  { segment: null, href: "/account/", label: "Overview", short: "Home", icon: LayoutGrid },
  { segment: "chats", href: "/account/chats/", label: "My chats", short: "Chats", icon: MessagesSquare },
  { segment: "profile", href: "/account/profile/", label: "My profile", short: "Profile", icon: UserRound },
  { segment: "plan", href: "/account/plan/", label: "My plan", short: "Plan", icon: Sparkles },
  { segment: "security", href: "/account/security/", label: "Security", short: "Security", icon: ShieldCheck },
  { segment: "settings", href: "/account/settings/", label: "Settings", short: "Settings", icon: SlidersHorizontal },
];

/**
 * The signed-in area: guards every /account/ page, then lays out the sidebar (desktop) or the bottom tab bar
 * (phones and tablets) around the section. The data itself is protected by row-level security in the database;
 * this guard only decides what to show.
 */
export function DashboardShell({ children }: { children: ReactNode }) {
  const { status, user, profileStatus, deliberate, signOut, refreshProfile } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  // Signed-out visitors go to sign in and come back to the page they asked for.
  useEffect(() => {
    // Deliberate sign-outs and deletions navigate on their own.
    if (status === "signedOut" && !deliberate) router.replace(`/signin/?next=${encodeURIComponent(pathname)}&notice=session-expired`);
  }, [status, deliberate, router, pathname]);

  // Re-check the session with the server, not just local storage: on arrival and whenever the tab comes back into
  // view. A deleted, banned or signed-out-everywhere account is signed out here and sent to sign in.
  useEffect(() => {
    if (status !== "signedIn") return;
    const check = () =>
      supabase()
        .auth.getUser()
        .then(({ error }) => {
          if (error && (error.status === 401 || error.status === 403 || authCode(error) === "user_not_found" || authCode(error) === "session_not_found"))
            signOut("local");
        });
    check();
    const onVis = () => document.visibilityState === "visible" && check();
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [status, signOut]);

  if (status === "unconfigured") return <NotConfigured />;
  if (status !== "signedIn" || !user) return <Skeleton />;

  return (
    <div className="px-[max(5vw,16px)] pt-24 pb-[calc(7rem+env(safe-area-inset-bottom))] sm:pt-28 lg:pb-24">
      <div className="mx-auto grid max-w-[1180px] gap-10 lg:grid-cols-[236px_minmax(0,1fr)] lg:gap-14">
        <Sidebar />
        <div className="min-w-0">
          {profileStatus === "error" && (
            <Alert tone="error" className="mb-8">
              <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
                We couldn&apos;t load your profile, so some details may be missing.
                <button type="button" onClick={() => refreshProfile()} className="inline-flex items-center gap-1.5 font-semibold underline decoration-2 underline-offset-4">
                  <RotateCw className="size-4" aria-hidden /> Try again
                </button>
              </span>
            </Alert>
          )}
          {children}
        </div>
      </div>
      <TabBar />
    </div>
  );
}

function Sidebar() {
  const { user, profile, signOut } = useAuth();
  const router = useRouter();
  const seg = useSelectedLayoutSegment();
  const avatar = useAvatar();
  const [prefs] = usePrefs();
  const plan = PLANS[profile?.plan ?? "free"];
  const impact = useImpactLinks();
  const extra: Item[] = [
    ...(impact.applications ? [{ segment: "applications", href: "/account/applications/", label: "My applications", short: "Apply", icon: HeartHandshake }] : []),
    ...(impact.reviewer ? [{ segment: "reviews", href: "/account/reviews/", label: "Reviews", short: "Reviews", icon: ClipboardCheck }] : []),
  ];

  return (
    <aside className="hidden lg:block">
      <div className="sticky top-[104px]">
        <Link href="/account/profile/" className="group flex items-center gap-3 rounded-[24px] p-2 -m-2 transition-colors hover:bg-lav" aria-label="Edit your profile">
          <span className="grid size-14 shrink-0 place-items-center rounded-[18px] bg-lav-2 transition-transform duration-300 ease-[var(--ease-spring)] group-hover:-rotate-6">
            <Creature id={avatar} mood="happy" track={prefs.mascotFollow} label="" className="h-[66%] w-auto" />
          </span>
          <span className="min-w-0">
            <span className="block truncate font-display font-bold">{nameFor(user, profile)}</span>
            <span className="mt-1 block">
              <Tag tone="lime">{plan.name}</Tag>
            </span>
          </span>
        </Link>

        <nav aria-label="Account" className="mt-8">
          <ul className="space-y-1">
            {[...NAV, ...extra].map((it, i) => {
              const active = seg === it.segment;
              return (
                <li key={it.href} className={i === NAV.length ? "mt-5 border-t-2 border-line pt-5" : undefined}>
                  {i === NAV.length && <p className="mb-2 px-4 font-display text-[0.75rem] font-bold tracking-[0.08em] text-ink-3 uppercase">MIMO Impact</p>}
                  <Link
                    href={it.href}
                    aria-current={active ? "page" : undefined}
                    className={`relative flex min-h-12 items-center gap-3 rounded-2xl px-4 font-display text-[0.9375rem] font-semibold transition-colors ${
                      active ? "text-ink" : "text-ink-2 hover:bg-lav hover:text-ink"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="dash-nav"
                        className="absolute inset-0 rounded-2xl bg-lav-2"
                        transition={{ type: "spring", stiffness: 420, damping: 34 }}
                        aria-hidden
                      />
                    )}
                    <it.icon className={`relative size-[1.125rem] ${active ? "text-purple-deep" : ""}`} aria-hidden />
                    <span className="relative">{it.label}</span>
                    {active && <span className="relative ml-auto size-2 rounded-full bg-lime" aria-hidden />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="mt-8 border-t-2 border-line pt-5">
          <p className="truncate px-4 text-[0.8125rem] text-ink-3" title={user?.email}>
            {user?.email}
          </p>
          <Button
            variant="ghost"
            className="mt-2 w-full justify-start! px-4!"
            onClick={async () => {
              await signOut();
              router.replace("/signin/?notice=signed-out");
            }}
          >
            <LogOut className="size-4" aria-hidden /> Sign out
          </Button>
        </div>
      </div>
    </aside>
  );
}

/** Phones and tablets: a thumb-friendly bar at the bottom of the screen. */
function TabBar() {
  const seg = useSelectedLayoutSegment();
  return (
    <nav
      aria-label="Account"
      data-tabbar
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="mx-auto grid max-w-[640px] grid-cols-6 px-1">
        {NAV.map((it) => {
          const active = seg === it.segment;
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                aria-current={active ? "page" : undefined}
                className={`relative flex h-16 flex-col items-center justify-center gap-1 rounded-2xl text-[0.6875rem] font-semibold transition-colors min-[380px]:text-[0.75rem] ${
                  active ? "text-ink" : "text-ink-3 active:bg-lav"
                }`}
              >
                <span className="relative grid h-8 w-12 place-items-center">
                  {active && (
                    <motion.span layoutId="dash-tab" className="absolute inset-0 rounded-full bg-lime" transition={{ type: "spring", stiffness: 420, damping: 32 }} aria-hidden />
                  )}
                  <it.icon className="relative size-5" aria-hidden />
                </span>
                {it.short}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Shown while the session is read from storage, shaped like the page that's coming. */
function Skeleton() {
  return (
    <div className="px-[max(5vw,16px)] pt-24 pb-24 sm:pt-28" role="status" aria-live="polite">
      <span className="sr-only">Opening your account…</span>
      <div className="mx-auto grid max-w-[1180px] gap-10 lg:grid-cols-[236px_minmax(0,1fr)] lg:gap-14" aria-hidden>
        <div className="hidden space-y-3 lg:block">
          <div className="flex items-center gap-3">
            <div className="size-14 animate-pulse rounded-[18px] bg-lav-2" />
            <div className="h-5 w-28 animate-pulse rounded-full bg-lav" />
          </div>
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="h-12 animate-pulse rounded-2xl bg-lav" style={{ animationDelay: `${i * 80}ms` }} />
          ))}
        </div>
        <div className="space-y-6">
          <div className="flex items-center gap-5">
            <div className="grid size-24 place-items-center rounded-[28px] bg-lav">
              <Creature id="mimo" mood="thinking" label="" className="h-[64%] w-auto animate-bob" />
            </div>
            <div className="space-y-3">
              <div className="h-4 w-24 animate-pulse rounded-full bg-lav" />
              <div className="h-9 w-56 animate-pulse rounded-full bg-lav-2" />
            </div>
          </div>
          <div className="h-36 animate-pulse rounded-[28px] bg-lav" />
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="h-28 animate-pulse rounded-[24px] bg-lav" />
            <div className="h-28 animate-pulse rounded-[24px] bg-lav" />
          </div>
        </div>
      </div>
    </div>
  );
}
