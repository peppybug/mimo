import { isTextSize, type TextSize } from "./textSize";

/**
 * Account preferences, stored in profiles.preferences (jsonb) so they follow the person to every device.
 * Only keys listed here are read; anything else in the column is kept untouched when saving.
 */
export type Prefs = {
  /** "system" follows the device's reduced-motion setting; "reduce" always calms MIMO down. */
  motion: "system" | "reduce";
  /** Whether the dashboard mascots' eyes follow the pointer. */
  mascotFollow: boolean;
  /** How big text is across the site and the app. See src/lib/textSize.ts. */
  textSize: TextSize;
};

export const DEFAULT_PREFS: Prefs = { motion: "system", mascotFollow: true, textSize: "standard" };

export function readPrefs(raw: unknown): Prefs {
  const p = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  return {
    motion: p.motion === "reduce" ? "reduce" : "system",
    mascotFollow: typeof p.mascotFollow === "boolean" ? p.mascotFollow : DEFAULT_PREFS.mascotFollow,
    textSize: isTextSize(p.textSize) ? p.textSize : DEFAULT_PREFS.textSize,
  };
}
