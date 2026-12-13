/*
 * Redirect safety. Every "where to go next" value that arrives in a URL goes through safeNext(), so a link like
 * /signin/?next=https://evil.example can never send someone off-site after signing in.
 */
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const DEFAULT_NEXT = "/account/";

/** Only same-site paths: one leading slash, no protocol, no backslashes, no control characters, not an auth page. */
export function safeNext(value: string | null | undefined, fallback = DEFAULT_NEXT): string {
  if (!value || value.length > 300) return fallback;
  if (!value.startsWith("/") || value.startsWith("//")) return fallback;
  if (/[\\\u0000-\u001f\u007f]/.test(value)) return fallback;
  try {
    // Must resolve to the same origin when parsed against a dummy origin
    const u = new URL(value, "https://mimo.invalid");
    if (u.origin !== "https://mimo.invalid") return fallback;
    const path = u.pathname;
    if (/^\/(signin|signup|auth|forgot-password|reset-password|verify-email)(\/|$)/.test(path)) return fallback;
    return path + u.search + u.hash;
  } catch {
    return fallback;
  }
}

/** Absolute URL of a page on this site, for links that Supabase puts in emails or redirects back to. */
export function siteUrl(path: string): string {
  return `${window.location.origin}${BASE}${path}`;
}
