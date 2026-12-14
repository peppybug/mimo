import type { CreatureId } from "@/components/mascot/creatures";
import type { Plan } from "@/lib/supabase";

/**
 * The MIMO plans: one source for the pricing page and the dashboard.
 * Plus and Pro aren't on sale yet (`onSale`), so nothing anywhere offers to charge for them.
 */
export type PlanInfo = {
  id: Plan;
  name: string;
  price: string;
  per?: string;
  tagline: string;
  features: string[];
  who: CreatureId;
  onSale: boolean;
};

export const PLANS: Record<Plan, PlanInfo> = {
  free: {
    id: "free",
    name: "MIMO Free",
    price: "€0",
    tagline: "A complete AI experience for everyone.",
    features: [
      "Powerful everyday AI",
      "Access to capable models, including selected advanced models",
      "Personal memory and personalization",
      "Coding and website creation",
      "Web search and research",
      "Basic voice conversations",
      "Image and file capabilities",
      "MIMO personalities",
      "MIMO Labs access",
    ],
    who: "mimo",
    onSale: true,
  },
  plus: {
    id: "plus",
    name: "MIMO Plus",
    price: "€7.99",
    per: "/month",
    tagline: "More freedom to do more.",
    features: [
      "Everything in Free",
      "Higher usage allowances",
      "More advanced research capacity",
      "Multi-step agent workflows",
      "Advanced coding workflows",
      "Larger project and file limits",
      "More voice usage",
      "Expanded memory capacity",
      "More image generation",
    ],
    who: "bean",
    onSale: false,
  },
  pro: {
    id: "pro",
    name: "MIMO Pro",
    price: "€17.99",
    per: "/month",
    tagline: "Maximum capacity for demanding users.",
    features: [
      "Everything in Plus",
      "Substantially higher usage allowances",
      "Larger context and project limits",
      "More extensive agent workflows",
      "More voice and image generation",
      "Advanced research capacity",
      "Early testing opportunities for selected major updates",
      "Higher experimental feature limits",
    ],
    who: "tofu",
    onSale: false,
  },
};

export const PLAN_ORDER: Plan[] = ["free", "plus", "pro"];

/* ------------------------------------------------------------------------------------------------------------------
 * Organisation plans (MIMO Business)
 *
 * Free, Plus and Pro above are personal plans: one person, stored in profiles.plan. Business is different: it
 * belongs to an organisation with members, an administrator and shared billing. So it has its own config and is
 * deliberately NOT part of `Plan` / PLAN_ORDER: nothing about personal plans, the database or the dashboard changes.
 *
 * Making Business purchasable later is a config change here, not a page rebuild:
 *   1. set `pricing` to a real price model (e.g. per seat) once it's decided;
 *   2. set `availability` to { status: "self_serve", checkout: "<key>" } when a checkout exists;
 *   the pricing page reads both through priceLabel() and businessCta().
 * ---------------------------------------------------------------------------------------------------------------- */

/** How a plan is priced. `custom` means quoted per organisation; the page shows "Custom pricing". */
export type Pricing =
  | { model: "custom" }
  | { model: "flat"; amount: number; currency: "EUR"; interval: "month" | "year" }
  | { model: "per_seat"; amount: number; currency: "EUR"; interval: "month" | "year"; minSeats?: number };

/** How an organisation gets the plan. Nothing here charges anyone; `checkout` names a future checkout product. */
export type Availability = { status: "contact_sales" } | { status: "self_serve"; checkout: string };

export type BusinessFeatureId = "workspace" | "billing" | "agents" | "documents" | "knowledge" | "integrations" | "admin" | "privacy";

export type OrgPlanInfo = {
  id: "business";
  name: string;
  audience: string;
  pricing: Pricing;
  availability: Availability;
  /** True while the product is being built: the page says so, and nothing is presented as usable today. */
  inDevelopment: boolean;
  features: { id: BusinessFeatureId; title: string; text: string }[];
  /** Things a business might ask MIMO's agents to do. */
  agentExamples: string[];
  who: CreatureId;
  /** Subject line for enquiries. */
  enquirySubject: string;
};

export const BUSINESS: OrgPlanInfo = {
  id: "business",
  name: "MIMO Business",
  audience: "For companies, teams, agencies and organisations that want AI integrated into their daily work.",
  pricing: { model: "custom" },
  availability: { status: "contact_sales" },
  inDevelopment: true,
  features: [
    { id: "workspace", title: "Team workspace", text: "Employees work together in one MIMO environment." },
    { id: "billing", title: "Shared billing", text: "One administrator manages subscriptions and spending." },
    { id: "agents", title: "Business agents", text: "Agents help with repetitive business workflows." },
    { id: "documents", title: "Document intelligence", text: "Analyse company documents, PDFs and spreadsheets." },
    { id: "knowledge", title: "Team knowledge", text: "Search approved company information." },
    { id: "integrations", title: "Integrations", text: "Connect tools such as calendars, email and project management software." },
    { id: "admin", title: "Admin dashboard", text: "Manage members, permissions and usage." },
    { id: "privacy", title: "Privacy controls", text: "Give businesses control over their data and access." },
  ],
  agentExamples: [
    "Summarise all the important emails from today.",
    "Prepare a response to this customer.",
    "Create a weekly report from these spreadsheets.",
    "Find a suitable meeting time for everyone.",
    "Help me organise our upcoming project.",
  ],
  who: "peanut",
  enquirySubject: "[MIMO] MIMO Business",
};

const money = (amount: number, currency: "EUR") =>
  new Intl.NumberFormat("en-IE", { style: "currency", currency, minimumFractionDigits: Number.isInteger(amount) ? 0 : 2 }).format(amount);

/** What the price line shows for a pricing model. */
export function priceLabel(p: Pricing): { price: string; per?: string } {
  switch (p.model) {
    case "custom":
      return { price: "Custom pricing" };
    case "flat":
      return { price: money(p.amount, p.currency), per: `/${p.interval}` };
    case "per_seat":
      return { price: money(p.amount, p.currency), per: `per seat /${p.interval}${p.minSeats ? `, from ${p.minSeats} seats` : ""}` };
  }
}

/** The call to action for an organisation plan, from its availability. */
export function businessCta(plan: OrgPlanInfo): { label: string; kind: "contact" | "checkout"; checkout?: string } {
  return plan.availability.status === "self_serve"
    ? { label: `Get ${plan.name}`, kind: "checkout", checkout: plan.availability.checkout }
    : { label: "Talk to us", kind: "contact" };
}
