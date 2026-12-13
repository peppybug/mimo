/**
 * Facts about MIMO used across the site and the legal pages. Change them here, once.
 */
export const SITE = {
  name: "MIMO",
  url: "https://peppybug.github.io/mimo",
  /** Public inbox for support and privacy requests. */
  email: "contact@historycheck.net",
  repo: "https://github.com/peppybug/mimo",
  issues: "https://github.com/peppybug/mimo/issues",
  team: "the MIMO team",
  /** Shown on the legal pages. Update it whenever a policy changes. */
  legalUpdated: "13 December 2026",
} as const;

export const mailto = (subject: string, body = "") =>
  `mailto:${SITE.email}?subject=${encodeURIComponent(subject)}${body ? `&body=${encodeURIComponent(body)}` : ""}`;
