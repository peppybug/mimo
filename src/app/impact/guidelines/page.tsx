import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Reveal } from "@/components/motion/Reveal";
import { PageHero, PageTransition } from "@/components/site/Page";
import { ButtonLink } from "@/components/ui/Button";
import { mailto, SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "MIMO Impact guidelines",
  description: "Who can apply to MIMO for Good and MIMO Grants, how applications are reviewed and selected, and how application data is used and kept.",
};

const A = ({ href, children }: { href: string; children: ReactNode }) => (
  <Link href={href} className="font-semibold text-purple-deep underline decoration-2 underline-offset-4">
    {children}
  </Link>
);

const sections: { id: string; title: string; body: ReactNode }[] = [
  {
    id: "review",
    title: "How applications are reviewed",
    body: (
      <>
        <ul>
          <li>Every application is read individually by a person on the MIMO team who has been given reviewer access. Nothing is approved or rejected automatically, and no AI makes the decision.</li>
          <li>We may shortlist an application to look at it more closely, and we may ask you questions. You answer them on your applications page.</li>
          <li>Each application ends with a decision: approved or not selected. You see it on your applications page.</li>
          <li>We start small, with a handful of organisations and projects at a time. That means many good applications won&apos;t be selected. It isn&apos;t a judgement of your work.</li>
          <li>We don&apos;t promise a response time yet. The programmes are new and the team is small.</li>
          <li>Reviewers can&apos;t review their own applications.</li>
        </ul>
      </>
    ),
  },
  {
    id: "for-good",
    title: "MIMO for Good: who can apply",
    body: (
      <>
        <p>Organisations whose main purpose is social good, of any size and in any country:</p>
        <ul>
          <li>non-profit organisations, charities and community groups;</li>
          <li>educational initiatives;</li>
          <li>organisations supporting disadvantaged communities;</li>
          <li>social enterprises whose main purpose is social good rather than profit.</li>
        </ul>
        <p>The person applying must be 18 or older and allowed to act for the organisation. One open application per account at a time.</p>
        <p>We won&apos;t support political parties or campaigns, organisations that promote hatred or discrimination, or activities that are illegal or harmful. Individuals with a project should apply to MIMO Grants instead.</p>
      </>
    ),
  },
  {
    id: "grants",
    title: "MIMO Grants: who can apply",
    body: (
      <>
        <p>Individuals, students, non-profits and community organisations with a project that creates a positive impact, for example in education, accessibility, digital skills or the local community.</p>
        <ul>
          <li>The person applying must be 18 or older (see &ldquo;Young people&rdquo; below).</li>
          <li>The project should be underway or ready to start, with a clear idea of who it helps.</li>
          <li>Up to three open applications per account, for different projects.</li>
        </ul>
        <p>We won&apos;t support projects that are mainly for private profit, political campaigning, or anything illegal or harmful.</p>
      </>
    ),
  },
  {
    id: "selection",
    title: "What we look for",
    body: (
      <>
        <p>These guidelines help us compare applications fairly. No single one decides.</p>
        <ul>
          <li><strong>Benefit to people.</strong> Who is helped, and how clearly.</li>
          <li><strong>Need.</strong> Whether our support would make a real difference, especially for people and groups with few other options.</li>
          <li><strong>Feasibility.</strong> Whether the plan is realistic for the people involved.</li>
          <li><strong>Fit.</strong> For MIMO for Good, how MIMO itself would help the work. For MIMO Grants, whether a small grant, mentorship or MIMO tools are the right kind of help.</li>
          <li><strong>Responsibility.</strong> Using technology, and AI in particular, in a way that respects people.</li>
        </ul>
        <p>We may also aim for a mix of countries, kinds of organisation and kinds of project.</p>
      </>
    ),
  },
  {
    id: "approval",
    title: "What approval means",
    body: (
      <>
        <p>
          Applying never guarantees funding, free access or any other support. When an application is approved, nothing is
          given automatically: we contact you to agree what the support is, for how long and on what terms, in writing.
        </p>
        <ul>
          <li>MIMO for Good: complimentary access to MIMO Plus or Pro, once those plans are available. MIMO is launching in 2027.</li>
          <li>MIMO Grants: grant amounts are small and decided case by case. There are no fixed amounts.</li>
        </ul>
        <p>MIMO Impact is an initiative of MIMO. It isn&apos;t a foundation or a registered charity.</p>
      </>
    ),
  },
  {
    id: "young-people",
    title: "Young people",
    body: (
      <>
        <p>
          Applicants must be 18 or older. If you&apos;re under 18 and have a project, a parent, guardian, teacher or school
          can apply for it: they are the applicant and our contact, and they need their own MIMO account.
        </p>
        <ul>
          <li>We don&apos;t ask for dates of birth.</li>
          <li>Please don&apos;t include personal details about children in an application: describe the group, not individuals.</li>
          <li>If we offer mentorship to a project involving under-18s, it goes through the responsible adult.</li>
        </ul>
      </>
    ),
  },
  {
    id: "data",
    title: "How we use and keep your application",
    body: (
      <>
        <p>
          <strong>What we collect.</strong> Only what we need to review your application: the answers on the form, your
          name, country and the email address on your MIMO account, the messages you exchange with us about the
          application, and its status history. We don&apos;t accept file uploads: please share links instead. Please
          don&apos;t include sensitive details (such as health information) about yourself or the people you help.
        </p>
        <p>
          <strong>Why.</strong> To review your application, contact you about it and, if it&apos;s approved, arrange the
          support. It&apos;s never used for advertising, never sold, and never used to train AI models.
        </p>
        <p>
          <strong>Who sees it.</strong> Only you, and the people on the MIMO team who have been individually given reviewer
          access. Other applicants never see it. Reviewers&apos; internal notes aren&apos;t shown to you. The data is
          stored with our database provider, like your account (see the <A href="/privacy/#impact">Privacy Policy</A>).
        </p>
        <p>
          <strong>How long.</strong> Open applications are kept until there&apos;s a decision. Applications that aren&apos;t
          selected are deleted automatically 12 months after the decision. Approved applications are deleted 24 months
          after the decision, so we can look after the support we agreed. You can withdraw an application at any time on
          your applications page: it&apos;s deleted immediately. Deleting your MIMO account deletes your applications too.
          Encrypted backups can hold a copy for a limited time, as the Privacy Policy explains.
        </p>
      </>
    ),
  },
  {
    id: "contact",
    title: "Questions",
    body: (
      <p>
        Email {SITE.email} and include your application reference if you have one. These guidelines may change as the
        programmes develop; we&apos;ll note any change in the <A href="/changelog/">changelog</A>.
      </p>
    ),
  },
];

export default function Guidelines() {
  return (
    <PageTransition>
      <PageHero eyebrow="MIMO Impact" title="Guidelines for applicants" who="moon" mood="thinking">
        Who can apply, how we choose, and what happens to your data. Please read this before you apply.
      </PageHero>
      <div className="px-[max(5vw,16px)] pb-28">
        <div className="mx-auto grid max-w-[1180px] gap-12 lg:grid-cols-[220px_minmax(0,1fr)]">
          <nav aria-label="On this page" className="hidden lg:block">
            <ul className="sticky top-28 space-y-1 border-l-2 border-line">
              {sections.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="-ml-0.5 block border-l-2 border-transparent py-1.5 pl-4 text-[0.9375rem] text-ink-2 hover:border-purple-strong hover:text-ink">
                    {s.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="min-w-0 max-w-[46rem]">
            {sections.map((s) => (
              <Reveal key={s.id}>
                <section id={s.id} className="scroll-mt-28 border-t-2 border-line py-9 first:border-t-0 first:pt-0">
                  <h2 className="text-[1.5rem] leading-tight font-extrabold">{s.title}</h2>
                  <div className="mt-4 space-y-4 text-ink-2 [&_li]:pl-1 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">{s.body}</div>
                </section>
              </Reveal>
            ))}
            <div className="mt-6 flex flex-wrap gap-3">
              <ButtonLink href="/impact/apply/for-good/" variant="ink">
                Apply to MIMO for Good
              </ButtonLink>
              <ButtonLink href="/impact/apply/grants/" variant="outline">
                Apply to MIMO Grants
              </ButtonLink>
              <a href={mailto("MIMO Impact question")} className="inline-flex min-h-12 items-center px-2 font-display text-[0.875rem] font-semibold text-purple-deep underline decoration-2 underline-offset-4">
                Ask a question
              </a>
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
