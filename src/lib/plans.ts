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
