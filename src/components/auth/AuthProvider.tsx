"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { authConfigured, supabase, type Profile } from "@/lib/supabase";

export type AuthStatus = "unconfigured" | "loading" | "signedOut" | "signedIn";

type AuthState = {
  status: AuthStatus;
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  /** Re-read the profile row (after an update). */
  refreshProfile: () => Promise<Profile | null>;
  /** Sign out on this device, or everywhere. */
  signOut: (scope?: "local" | "global") => Promise<void>;
  /** True after the person signed out on purpose (so protected pages don't say "session expired"). */
  deliberate: boolean;
};

const AuthContext = createContext<AuthState>({
  status: authConfigured ? "loading" : "unconfigured",
  user: null,
  session: null,
  profile: null,
  refreshProfile: async () => null,
  signOut: async () => {},
  deliberate: false,
});

export const useAuth = () => useContext(AuthContext);

async function loadProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase().from("profiles").select("*").eq("id", userId).maybeSingle();
  if (error) return null;
  return data as Profile | null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(authConfigured ? "loading" : "unconfigured");
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [deliberate, setDeliberate] = useState(false);

  useEffect(() => {
    if (!authConfigured) return;
    const sb = supabase();
    let alive = true;

    const apply = (s: Session | null) => {
      if (!alive) return;
      setSession(s);
      setStatus(s ? "signedIn" : "signedOut");
      if (s) setDeliberate(false);
      if (!s) return setProfile(null);
      // Supabase advises against awaiting other Supabase calls inside the auth callback; defer it.
      setTimeout(() => loadProfile(s.user.id).then((p) => alive && setProfile(p)), 0);
    };

    sb.auth.getSession().then(({ data }) => apply(data.session));
    const { data: sub } = sb.auth.onAuthStateChange((event, s) => {
      if (event === "INITIAL_SESSION") return; // handled by getSession above
      if (event === "TOKEN_REFRESHED" && s) return setSession(s);
      apply(s);
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!session) return null;
    const p = await loadProfile(session.user.id);
    setProfile(p);
    return p;
  }, [session]);

  const signOut = useCallback(async (scope: "local" | "global" = "local") => {
    if (!authConfigured) return;
    setDeliberate(true);
    await supabase().auth.signOut({ scope });
    setSession(null);
    setProfile(null);
    setStatus("signedOut");
  }, []);

  const value = useMemo<AuthState>(
    () => ({ status, user: session?.user ?? null, session, profile, refreshProfile, signOut, deliberate }),
    [status, session, profile, refreshProfile, signOut, deliberate],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** What to call someone: their display name, else the part of their email before the @. */
export function nameFor(user: User | null, profile: Profile | null): string {
  return profile?.display_name || user?.email?.split("@")[0] || "there";
}
