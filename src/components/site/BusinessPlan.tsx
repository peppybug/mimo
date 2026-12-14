import { ArrowRight, BookOpenCheck, Bot, CircleCheck, FileSpreadsheet, LayoutDashboard, Mail, Plug, ShieldCheck, Users, Wallet, type LucideIcon } from "lucide-react";
import { Creature } from "@/components/mascot/Creature";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/Reveal";
import { buttonClass } from "@/components/ui/Button";
import { LaunchButton } from "@/components/site/LaunchButton";
import { BUSINESS, businessCta, priceLabel, type BusinessFeatureId, type OrgPlanInfo } from "@/lib/plans";
import { mailto } from "@/lib/site";

const ICONS: Record<BusinessFeatureId, LucideIcon> = {
  workspace: Users,
  billing: Wallet,
  agents: Bot,
  documents: FileSpreadsheet,
  knowledge: BookOpenCheck,
  integrations: Plug,
  admin: LayoutDashboard,
  privacy: ShieldCheck,
};

/** How a business agent works: MIMO does the preparation, the person decides what actually happens. */
const FLOW = [
  { t: "Research", d: "Reads what's relevant: emails, documents, calendars." },
  { t: "Plan", d: "Works out the steps and what's needed." },
  { t: "Prepare", d: "Drafts the reply, the report or the proposal." },
  { t: "You approve", d: "Nothing is sent, bought or booked until you say so." },
];

/**
 * The MIMO Business section of the pricing page. Everything shown comes from BUSINESS in lib/plans.ts, so changing
 * the price model or opening a checkout there updates this section without touching the layout.
 */
export function BusinessPlan({ plan = BUSINESS }: { plan?: OrgPlanInfo }) {
  const { price, per } = priceLabel(plan.pricing);
  const cta = businessCta(plan);
  const enquiry = mailto(
    plan.enquirySubject,
    "Hi MIMO team,\n\nOrganisation:\nTeam size:\nWhat we'd like MIMO to help with:\n\n",
  );

  return (
    <section id="business" aria-labelledby="business-title" className="scroll-mt-24 px-[max(5vw,16px)] pb-20 sm:pb-28">
      <div className="mx-auto max-w-[1180px] overflow-hidden rounded-[40px] border-2 border-line bg-white">
        {/* Header: name, audience, price, call to action */}
        <div className="relative grid gap-8 bg-[#ecfccb] px-7 py-10 sm:px-12 sm:py-14 lg:grid-cols-[1.4fr_1fr] lg:items-end">
          <Reveal>
            <p className="flex flex-wrap items-center gap-2">
              <span className="font-display text-[0.8125rem] font-bold tracking-wide text-[#3f6212] uppercase">For organisations</span>
              {plan.inDevelopment && (
                <span className="rounded-full bg-ink px-2.5 py-0.5 font-display text-[0.6875rem] font-bold tracking-wide text-lime uppercase">
                  In development
                </span>
              )}
            </p>
            <h2 id="business-title" className="mt-3 text-[clamp(2.2rem,5vw,3.5rem)] leading-[1.02] font-extrabold tracking-[-0.02em]">
              {plan.name}
            </h2>
            <p className="mt-4 max-w-[34rem] text-lg text-ink-2">{plan.audience}</p>
          </Reveal>
          <Reveal delay={0.08} className="relative">
            <p className="flex flex-wrap items-baseline gap-x-2" data-testid="business-price">
              <span className="text-[clamp(2rem,4vw,2.75rem)] leading-none font-black tracking-[-0.03em]">{price}</span>
              {per && <span className="font-medium text-ink-2">{per}</span>}
            </p>
            <p className="mt-2 text-[0.9375rem] text-ink-2">
              {plan.pricing.model === "custom" ? "Priced for your organisation and team size." : "Billed to your organisation."}
            </p>
            {cta.kind === "contact" ? (
              <a href={enquiry} className={buttonClass({ variant: "ink", size: "lg", className: "mt-6 w-full sm:w-auto" })}>
                <Mail className="size-[1.125rem]" aria-hidden /> {cta.label}
              </a>
            ) : (
              // A checkout doesn't exist yet. When it does, this is the one place to connect it (cta.checkout names the product).
              <LaunchButton kind="business" variant="ink" size="lg" className="mt-6 w-full sm:w-auto">
                {cta.label}
              </LaunchButton>
            )}
            <Creature id={plan.who} mood="happy" label="" className="pointer-events-none absolute -top-24 right-0 hidden h-20 w-auto animate-bob lg:block" />
          </Reveal>
        </div>

        {/* What's included */}
        <div className="px-7 py-12 sm:px-12 sm:py-14">
          <Reveal>
            <h3 className="font-display text-[1.25rem] font-bold">What MIMO Business brings to a team</h3>
          </Reveal>
          <Stagger as="ul" className="mt-8 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4" gap={0.05}>
            {plan.features.map((f) => {
              const Icon = ICONS[f.id];
              return (
                <StaggerItem as="li" key={f.id} className="border-t-2 border-line pt-5">
                  <span className="grid size-10 place-items-center rounded-[14px] bg-lav">
                    <Icon className="size-5 text-purple-deep" aria-hidden />
                  </span>
                  <p className="mt-4 font-display font-bold">{f.title}</p>
                  <p className="mt-1 text-[0.9375rem] text-ink-2">{f.text}</p>
                </StaggerItem>
              );
            })}
          </Stagger>
        </div>

        {/* Business agents */}
        <div className="grid gap-10 bg-ink px-7 py-12 text-white sm:px-12 sm:py-16 lg:grid-cols-[1fr_1.1fr] lg:gap-14">
          <Reveal>
            <p className="font-display text-[0.8125rem] font-bold tracking-wide text-lime uppercase">The really interesting part</p>
            <h3 className="mt-3 text-[clamp(1.75rem,3.6vw,2.5rem)] leading-[1.05] font-extrabold">Business agents</h3>
            <p className="mt-4 max-w-[30rem] text-lg text-white/80">
              Not just more messages. Imagine a small business simply telling MIMO what it needs. MIMO handles the research,
              planning and preparation, then asks for approval before doing things such as sending emails, making purchases or
              booking services.
            </p>
            <ol className="mt-8 grid gap-3 sm:grid-cols-2" aria-label="How a business agent works">
              {FLOW.map((s, i) => (
                <li key={s.t} className={`rounded-[20px] p-4 ${i === FLOW.length - 1 ? "bg-lime text-ink" : "bg-white/[0.07]"}`}>
                  <p className="flex items-center gap-2 font-display font-bold">
                    {i === FLOW.length - 1 ? (
                      <CircleCheck className="size-4" aria-hidden />
                    ) : (
                      <span className="grid size-5 place-items-center rounded-full bg-white/15 text-[0.6875rem]" aria-hidden>
                        {i + 1}
                      </span>
                    )}
                    {s.t}
                  </p>
                  <p className={`mt-1 text-[0.875rem] ${i === FLOW.length - 1 ? "text-ink-2" : "text-white/70"}`}>{s.d}</p>
                </li>
              ))}
            </ol>
          </Reveal>

          <Reveal delay={0.1}>
            <ul className="space-y-3" aria-label="Things a business could ask MIMO">
              {plan.agentExamples.map((q, i) => (
                <li key={q} className={`flex ${i % 2 ? "justify-end" : "justify-start"}`}>
                  <span className="max-w-[26rem] rounded-[22px] bg-white px-5 py-3 text-[1rem] font-semibold text-ink">&ldquo;{q}&rdquo;</span>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex items-start gap-3 rounded-[22px] border-2 border-white/15 p-4">
              <Creature id="mimo" mood="thinking" label="" className="h-10 w-auto shrink-0" />
              <p className="text-[0.9375rem] text-white/80">
                <span className="font-bold text-white">Draft ready.</span> Here&apos;s the reply to the customer. Shall I send it?{" "}
                <span className="mt-2 flex gap-2" aria-hidden>
                  <span className="rounded-full bg-lime px-3 py-1 text-[0.8125rem] font-bold text-ink">Approve and send</span>
                  <span className="rounded-full bg-white/10 px-3 py-1 text-[0.8125rem] font-bold">Edit first</span>
                </span>
              </p>
            </div>
            <p className="mt-3 text-[0.8125rem] text-white/50">An illustration of how approvals will work, not a live feature.</p>
          </Reveal>
        </div>

        <div className="flex flex-col gap-4 px-7 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-12">
          <p className="max-w-[40rem] text-[0.9375rem] text-ink-3">
            MIMO Business is in development. The features above describe what we&apos;re building; they aren&apos;t available yet, and
            nothing can be bought today.
          </p>
          <a href={enquiry} className="inline-flex min-h-11 shrink-0 items-center gap-1.5 font-display text-[0.9375rem] font-semibold text-ink underline decoration-2 underline-offset-4 hover:text-purple-deep">
            Tell us what your team needs <ArrowRight className="size-4" strokeWidth={2.5} aria-hidden />
          </a>
        </div>
      </div>
    </section>
  );
}
