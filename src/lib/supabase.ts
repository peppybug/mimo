import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/*
 * The one Supabase client for the browser.
 *
 * MIMO is a static site (GitHub Pages), so there is no server of ours in the middle: the browser talks to
 * Supabase directly. That is safe because:
 *   - the publishable key only identifies the project; it grants nothing by itself;
 *   - every table has row-level security, so the database decides what each signed-in user may read or change;
 *   - privileged work (deleting an auth user) runs inside Postgres as a SECURITY DEFINER function that only acts
 *     on the caller's own id, taken from their verified token.
 * No secret or service-role key is ever shipped to the browser.
 *
 * Sessions persist in localStorage and refresh automatically. PKCE is used for every redirect-based flow.
 */
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** False when the build has no Supabase settings: the site then says accounts aren't open yet. */
export const authConfigured = Boolean(url && key);
export const googleEnabled = authConfigured && process.env.NEXT_PUBLIC_AUTH_GOOGLE === "true";

let client: SupabaseClient | null = null;

/** The shared client. Only call this in the browser and only when authConfigured is true. */
export function supabase(): SupabaseClient {
  if (!authConfigured) throw new Error("Supabase is not configured");
  client ??= createClient(url!, key!, {
    auth: {
      flowType: "pkce",
      persistSession: true,
      autoRefreshToken: true,
      // Redirect results are handled explicitly by /auth/confirm/ and /auth/callback/
      detectSessionInUrl: false,
      storageKey: "mimo-auth",
    },
  });
  return client;
}

export type Plan = "free" | "plus" | "pro";

export type Profile = {
  id: string;
  display_name: string | null;
  avatar: string | null;
  plan: Plan;
  /** May use MIMO AI (testers). Set by the operator; users can't change it. */
  ai_access: boolean;
  preferences: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};
