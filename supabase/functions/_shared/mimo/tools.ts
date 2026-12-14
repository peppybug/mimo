/**
 * MIMO's tools. A tool is something MIMO can do beyond writing text; the model asks for it, the server runs it.
 *
 * Every tool declares a risk level, and the engine enforces it:
 *   read  – looks something up, changes nothing (runs automatically)
 *   draft – creates something for the person to review, sends nothing anywhere (runs automatically)
 *   act   – changes something outside MIMO: sends, buys, books, posts. NEVER runs from the model. It needs the
 *           person's explicit confirmation of exactly what will happen, checked on the server. That confirmation flow
 *           (pending_actions) is built together with the first act tool; until then the engine refuses act calls.
 *
 * Tools never receive credentials through the model: anything secret is looked up inside `run` on the server.
 * Which tools are switched on is an operator setting (ai_settings.enabled_tools).
 */
import type { ToolSpec } from "../ai/types.ts";

export type Risk = "read" | "draft" | "act";

/**
 * Broad abilities. The persona tells the model which of these it has, generated from the enabled tools, so MIMO never
 * claims an ability it doesn't have, and doesn't deny one it does.
 */
export type Capability = "time" | "web" | "memory" | "code" | "files" | "actions";

export type ToolContext = {
  userId: string;
  conversationId: string;
  /** The person's IANA time zone as reported by their device, if valid. */
  timezone: string | null;
  signal?: AbortSignal;
};

export type ToolOutcome = { content: string; isError?: boolean };

export interface Tool extends ToolSpec {
  risk: Risk;
  capability: Capability;
  /** Shown to the person while it runs, e.g. "Checking the time". */
  label: string;
  /** Shown afterwards, e.g. "Checked the time". */
  doneLabel: string;
  run(input: Record<string, unknown>, ctx: ToolContext): Promise<ToolOutcome>;
}

export function validTimeZone(tz: unknown): string | null {
  if (typeof tz !== "string" || !tz || tz.length > 64) return null;
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone: tz });
    return tz;
  } catch {
    return null;
  }
}

const currentTime: Tool = {
  name: "get_current_time",
  description:
    "Get the current date and time. Use it whenever the answer depends on today's date or the time (deadlines, ages, 'how long until', scheduling, 'what day is it'). Defaults to the person's own time zone.",
  inputSchema: {
    type: "object",
    properties: { timezone: { type: "string", description: "Optional IANA time zone, e.g. 'Europe/Amsterdam'. Omit to use the person's own." } },
    additionalProperties: false,
  },
  risk: "read",
  capability: "time",
  label: "Checking the time",
  doneLabel: "Checked the time",
  run(input, ctx) {
    const asked = input.timezone === undefined ? null : validTimeZone(input.timezone);
    if (input.timezone !== undefined && !asked) return Promise.resolve({ content: `Unknown time zone: ${String(input.timezone).slice(0, 64)}`, isError: true });
    const tz = asked ?? ctx.timezone ?? "UTC";
    const now = new Date();
    const local = new Intl.DateTimeFormat("en-GB", {
      timeZone: tz,
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZoneName: "longOffset",
    }).format(now);
    const note = !asked && !ctx.timezone ? " (the person's time zone is unknown, so this is UTC)" : "";
    return Promise.resolve({ content: `${local}, time zone ${tz}${note}. ISO 8601 UTC: ${now.toISOString()}` });
  },
};

/** Every tool MIMO knows. Add new tools here; switch them on per environment in ai_settings.enabled_tools. */
export const TOOLS: Record<string, Tool> = {
  [currentTime.name]: currentTime,
};

export function enabledTools(names: string[] | null | undefined): Tool[] {
  return (names ?? []).map((n) => TOOLS[n]).filter((t): t is Tool => !!t);
}
