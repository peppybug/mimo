import { supabase } from "@/lib/supabase";

/*
 * MIMO Impact applications: shared definitions for the apply forms, the applicant's page and the reviewer page.
 *
 * Everything that matters is enforced by the database (supabase/migrations/20261218090000_impact.sql): who can read
 * what, which fields are required and how long they may be, whether a programme is open, who is a reviewer. The
 * limits here only mirror those rules so people see problems before they press submit.
 */

export type Programme = "for_good" | "grants";
export type Status = "submitted" | "under_review" | "more_info" | "approved" | "rejected";

export const PROGRAMMES: Record<Programme, { name: string; short: string; href: string; prefix: string }> = {
  for_good: { name: "MIMO for Good", short: "For Good", href: "/impact/apply/for-good/", prefix: "FG" },
  grants: { name: "MIMO Grants", short: "Grants", href: "/impact/apply/grants/", prefix: "GR" },
};

export const STATUSES: Record<Status, { label: string; tone: "lav" | "lime" | "ink" | "line"; applicant: string }> = {
  submitted: { label: "Submitted", tone: "lav", applicant: "We have your application. Nobody has started reviewing it yet." },
  under_review: { label: "Under review", tone: "lav", applicant: "Someone from MIMO is reading your application." },
  more_info: { label: "More information requested", tone: "ink", applicant: "We have a question for you. Please answer it below." },
  approved: { label: "Approved", tone: "lime", applicant: "Your application was approved. We'll be in touch about the next steps." },
  rejected: { label: "Not selected", tone: "line", applicant: "Your application wasn't selected this time." },
};
/** Reviewers see the plain status names. */
export const REVIEW_LABEL: Record<Status, string> = {
  submitted: "Submitted",
  under_review: "Under review",
  more_info: "More information requested",
  approved: "Approved",
  rejected: "Rejected",
};
export const OPEN_STATUSES: Status[] = ["submitted", "under_review", "more_info"];

/* ---------------------------------------------------------------------------------------------- fields */

export type Option = { value: string; label: string; hint?: string };
export type FieldDef = {
  key: string;
  label: string;
  hint?: string;
  kind: "text" | "url" | "textarea" | "choice" | "multi" | "links";
  min?: number;
  max: number;
  optional?: boolean;
  options?: Option[];
  /** Only shown (and required) when another field has this value. */
  when?: { key: string; value: string };
  autoComplete?: string;
  placeholder?: string;
};
export type StepDef = { id: string; title: string; intro?: string; fields: FieldDef[] };

const contactName: FieldDef = { key: "contact_name", label: "Your name", hint: "The person we should talk to about this application.", kind: "text", min: 2, max: 100, autoComplete: "name" };
const country: FieldDef = { key: "country", label: "Country", kind: "text", min: 2, max: 80, autoComplete: "country-name" };

export const FORMS: Record<Programme, StepDef[]> = {
  for_good: [
    {
      id: "organisation",
      title: "Your organisation",
      fields: [
        { key: "org_name", label: "Organisation name", kind: "text", min: 2, max: 150, autoComplete: "organization" },
        { key: "website", label: "Website", hint: "Optional. Starts with https://", kind: "url", max: 300, optional: true, placeholder: "https://", autoComplete: "url" },
        {
          key: "org_type",
          label: "Type of organisation",
          kind: "choice",
          max: 40,
          options: [
            { value: "charity", label: "Registered charity" },
            { value: "non_profit", label: "Non-profit organisation" },
            { value: "community_group", label: "Community group" },
            { value: "social_enterprise", label: "Social enterprise" },
            { value: "education", label: "Educational initiative" },
            { value: "other", label: "Something else" },
          ],
        },
        { key: "org_type_other", label: "What kind of organisation?", kind: "text", min: 2, max: 100, when: { key: "org_type", value: "other" } },
        country,
      ],
    },
    { id: "contact", title: "Contact", intro: "We'll contact this person about the application.", fields: [contactName] },
    {
      id: "work",
      title: "Your work",
      fields: [
        { key: "what_you_do", label: "What does your organisation do?", kind: "textarea", min: 20, max: 2000 },
        { key: "who_you_support", label: "Who do you support or help?", kind: "textarea", min: 20, max: 2000 },
      ],
    },
    {
      id: "mimo",
      title: "MIMO and you",
      fields: [
        { key: "why_mimo", label: "How would MIMO help your organisation?", hint: "The jobs you'd use it for, and what that would free up.", kind: "textarea", min: 20, max: 2000 },
        {
          key: "plan",
          label: "Which plan are you asking for?",
          kind: "choice",
          max: 10,
          options: [
            { value: "plus", label: "MIMO Plus", hint: "For everyday work" },
            { value: "pro", label: "MIMO Pro", hint: "For heavier, longer work" },
          ],
        },
        { key: "plan_reason", label: "Why that plan?", kind: "textarea", min: 20, max: 1000 },
      ],
    },
  ],
  grants: [
    {
      id: "you",
      title: "About you",
      fields: [
        {
          key: "applicant_type",
          label: "Who is applying?",
          kind: "choice",
          max: 20,
          options: [
            { value: "individual", label: "An individual" },
            { value: "student", label: "A student" },
            { value: "non_profit", label: "A non-profit" },
            { value: "community_org", label: "A community organisation" },
            { value: "other", label: "Something else" },
          ],
        },
        { ...contactName, label: "Your name", hint: "If you apply for an organisation, the person we should talk to." },
        country,
      ],
    },
    {
      id: "project",
      title: "Your project",
      fields: [
        { key: "project_name", label: "Project name", kind: "text", min: 2, max: 150 },
        { key: "description", label: "Describe the project", kind: "textarea", min: 20, max: 3000 },
        { key: "problem", label: "What problem does it address?", kind: "textarea", min: 20, max: 2000 },
      ],
    },
    {
      id: "impact",
      title: "Impact",
      fields: [
        { key: "beneficiaries", label: "Who would benefit?", kind: "textarea", min: 20, max: 2000 },
        { key: "impact", label: "How will it make a positive difference?", kind: "textarea", min: 20, max: 2000 },
      ],
    },
    {
      id: "support",
      title: "Support",
      fields: [
        {
          key: "support",
          label: "What support are you asking for?",
          hint: "Choose any that apply.",
          kind: "multi",
          max: 3,
          options: [
            { value: "funding", label: "A small grant" },
            { value: "mentorship", label: "Mentorship" },
            { value: "tools", label: "MIMO tools" },
          ],
        },
        { key: "support_details", label: "Tell us more about what would help", kind: "textarea", min: 10, max: 1500 },
        { key: "funding_estimate", label: "Estimated funding needed", hint: "Optional. A rough amount and currency is fine.", kind: "text", max: 200, optional: true },
        { key: "links", label: "Links to supporting material", hint: "Optional. Up to 5 links, one per line. Please share links rather than files.", kind: "links", max: 1600, optional: true, placeholder: "https://" },
      ],
    },
  ],
};

export type Answers = Record<string, string | string[] | undefined>;

export const isShown = (f: FieldDef, a: Answers) => !f.when || a[f.when.key] === f.when.value;

/** The same checks the database makes, so the form can point at problems early. Returns an error or null. */
export function checkField(f: FieldDef, a: Answers): string | null {
  if (!isShown(f, a)) return null;
  const v = a[f.key];
  if (f.kind === "multi") {
    const list = Array.isArray(v) ? v : [];
    return list.length ? null : "Choose at least one.";
  }
  const s = typeof v === "string" ? v.trim() : "";
  if (!s) return f.optional ? null : f.kind === "choice" ? "Choose one." : "Please fill this in.";
  if (f.kind === "choice") return f.options?.some((o) => o.value === s) ? null : "Choose one.";
  if (f.min && s.length < f.min) return `A little more, please: at least ${f.min} characters.`;
  if (s.length > f.max) return `That's too long: at most ${f.max} characters.`;
  if (f.kind === "url" || f.kind === "links") {
    const lines = s.split(/\s*\n\s*/).filter(Boolean);
    if (f.kind === "links" && lines.length > 5) return "Up to 5 links, please.";
    if (f.kind === "url" && lines.length > 1) return "Just one address, please.";
    if (lines.some((l) => !/^https?:\/\/[^\s/$.?#][^\s]*$/i.test(l) || l.length > 300)) return "Each link needs to start with https:// (or http://).";
  }
  return null;
}

/** The body sent to impact_submit: only the fields of this programme, trimmed. */
export function payload(programme: Programme, a: Answers, confirmed: boolean): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const step of FORMS[programme])
    for (const f of step.fields) {
      if (!isShown(f, a)) continue;
      const v = a[f.key];
      if (Array.isArray(v)) out[f.key] = v;
      else if (typeof v === "string" && v.trim()) out[f.key] = v.trim();
    }
  out.confirm_age = confirmed;
  out.confirm_no_guarantee = confirmed;
  out.confirm_data = confirmed;
  return out;
}

/** Field labels for showing stored answers, in form order. */
export function answerRows(programme: Programme, answers: Record<string, unknown>) {
  const rows: { key: string; label: string; value: string }[] = [];
  for (const step of FORMS[programme])
    for (const f of step.fields) {
      const v = answers[f.key];
      if (v === undefined || v === null || v === "") continue;
      const show = (x: string) => f.options?.find((o) => o.value === x)?.label ?? x;
      rows.push({ key: f.key, label: f.label, value: Array.isArray(v) ? v.map((x) => show(String(x))).join(", ") : show(String(v)) });
    }
  return rows;
}

/* ---------------------------------------------------------------------------------------------- errors */

/** Turns a database error code into something a person can act on. `field` is set when one answer is the problem. */
export function explain(message: string | undefined): { text: string; field?: string } {
  const m = message ?? "";
  const [code, field] = m.split(":");
  switch (code) {
    case "missing_field":
      return { text: "One of the required answers is missing.", field };
    case "invalid_length":
      return { text: "One of the answers is too short or too long.", field };
    case "invalid_field":
      return { text: "One of the answers isn't one of the choices.", field };
    case "invalid_link":
      return { text: "One of the links doesn't look right. Each needs to start with https://", field };
    case "confirmations_missing":
      return { text: "Please tick the confirmation before you submit." };
    case "programme_closed":
      return { text: "This programme isn't taking applications right now. Your answers are still here on this device." };
    case "already_open":
      return {
        text:
          "You already have an open application like this one. You can follow it, or add to it, on your applications page.",
      };
    case "too_many_open":
      return { text: "You already have three open Grants applications. Please wait for a decision on one of them first." };
    case "rate_limited":
      return { text: "That's a lot of activity in one day. Please try again tomorrow." };
    case "email_not_confirmed":
      return { text: "Please confirm your email address first: we've sent you a link." };
    case "not_signed_in":
      return { text: "Your session has ended. Please sign in again; your answers are kept on this device." };
    case "not_reviewer":
      return { text: "Only MIMO Impact reviewers can do that." };
    case "own_application":
      return { text: "You can't review your own application." };
    case "message_required":
      return { text: "Write the question for the applicant: they need to know what to send." };
    case "closed":
      return { text: "This application has been decided, so it can't take new messages. Email us if you need to." };
    case "not_found":
      return { text: "We couldn't find that application. It may have been withdrawn." };
    default:
      return { text: "Something went wrong on our side. Nothing was lost: please try again in a moment." };
  }
}

/* ---------------------------------------------------------------------------------------------- data */

export type Application = {
  id: string;
  reference: string;
  programme: Programme;
  user_id: string;
  status: Status;
  contact_name: string;
  contact_email: string;
  country: string;
  title: string;
  answers: Record<string, unknown>;
  created_at: string;
  updated_at: string;
  decided_at: string | null;
};
export type Message = { id: number; application_id: string; author: "applicant" | "mimo"; body: string; created_at: string };
export type ReviewEvent = {
  id: number;
  application_id: string;
  actor: string | null;
  kind: "submitted" | "status" | "shortlist" | "note" | "message" | "applicant_reply";
  from_status: Status | null;
  to_status: Status | null;
  note: string | null;
  created_at: string;
};

/** Which programmes are taking applications. Public. */
export async function programmeState(): Promise<Record<Programme, boolean>> {
  const { data, error } = await supabase().from("impact_programmes").select("programme, accepting");
  if (error) throw error;
  const out = { for_good: false, grants: false };
  for (const r of data ?? []) out[r.programme as Programme] = Boolean(r.accepting);
  return out;
}

export const APP_COLUMNS = "id, reference, programme, user_id, status, contact_name, contact_email, country, title, answers, created_at, updated_at, decided_at";

export const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
