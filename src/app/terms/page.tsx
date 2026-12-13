import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, type Section } from "@/components/site/LegalPage";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The terms for using the MIMO website and, when it opens, the MIMO assistant.",
};

const mail = (
  <a href={`mailto:${SITE.email}`} className="font-semibold text-purple-deep underline decoration-2 underline-offset-4 hover:text-ink">
    {SITE.email}
  </a>
);

const sections: Section[] = [
  {
    id: "about",
    title: "About these terms",
    body: (
      <>
        <p>
          These terms apply when you use the MIMO website. MIMO is built by {SITE.team}, based in the European Union
          (&ldquo;MIMO&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;). By using the site, you agree to these terms. If you
          don&apos;t agree, please don&apos;t use it.
        </p>
        <p>
          How we handle personal data is explained in our <Link href="/privacy/">Privacy Policy</Link> and{" "}
          <Link href="/cookies/">Cookie Policy</Link>.
        </p>
      </>
    ),
  },
  {
    id: "today",
    title: "MIMO today",
    body: (
      <p>
        MIMO is in development. Right now this website introduces MIMO and its characters, and you can create a free
        account. The assistant itself isn&apos;t available yet. Features shown on the site describe what we&apos;re building
        and may change before launch. When the app opens, we&apos;ll update these terms and tell you before the changes
        apply to your account.
      </p>
    ),
  },
  {
    id: "accounts",
    title: "Your account",
    body: (
      <>
        <p>A MIMO account is free. To create one you need to be at least 16 and give an email address you can access.</p>
        <ul>
          <li>Keep your password to yourself, and tell us at once if you think someone else got into your account.</li>
          <li>One person per account. Don&apos;t create accounts for someone else without their permission, or in bulk.</li>
          <li>You&apos;re responsible for what happens in your account, unless it&apos;s our fault.</li>
        </ul>
        <p>
          You can delete your account at any time from your account page. We may suspend or close an account that breaks
          these terms or puts MIMO or other people at risk. Except in urgent cases, we&apos;ll tell you why first.
        </p>
      </>
    ),
  },
  {
    id: "use",
    title: "Using the website",
    body: (
      <>
        <p>You&apos;re welcome to browse, share and link to the site. When you use it, please don&apos;t:</p>
        <ul>
          <li>break the law or help anyone else do so;</li>
          <li>try to disrupt, overload or gain unauthorised access to the site or the systems behind it;</li>
          <li>use automated tools to copy the site in a way that harms it or its visitors;</li>
          <li>pretend to be MIMO or suggest that we endorse you when we don&apos;t.</li>
        </ul>
      </>
    ),
  },
  {
    id: "ai",
    title: "AI-generated answers",
    body: (
      <>
        <p>
          MIMO is an AI assistant. AI can be wrong, incomplete or out of date, even when it sounds confident. When the
          assistant is available:
        </p>
        <ul>
          <li>check anything important before relying on it;</li>
          <li>don&apos;t treat answers as professional medical, legal, financial or safety advice;</li>
          <li>you&apos;re responsible for how you use what MIMO writes, including whether it&apos;s right for your situation.</li>
        </ul>
        <p>The friendly characters are a design choice. They aren&apos;t people and don&apos;t have opinions of their own.</p>
      </>
    ),
  },
  {
    id: "free",
    title: "Plans and payment",
    body: (
      <>
        <p>
          MIMO Free costs nothing and isn&apos;t a trial. MIMO Plus and MIMO Pro are optional paid plans with more capacity.
          The plans we intend to offer are described on our <Link href="/pricing/">pricing page</Link>. Every plan has
          fair-use limits to keep MIMO fast for everyone.
        </p>
        <p>
          MIMO hasn&apos;t launched, so no plan can be bought yet, and plans and prices may change before launch. Paid plans
          will come with their own terms for billing, renewal, cancellation and your right of withdrawal, which we&apos;ll
          show you before you buy. We&apos;ll never charge you anything without telling you the price first and getting your
          clear agreement.
        </p>
      </>
    ),
  },
  {
    id: "content",
    title: "Your content",
    body: (
      <p>
        Anything you send us, such as messages, files and feedback, stays yours, and so do the answers MIMO writes for you.
        You give us permission to use your content only as far as we need to reply to you and run MIMO, which includes
        sending your chat messages and files to the AI provider that writes the answer (see the Privacy Policy). Don&apos;t
        upload anything you don&apos;t have the right to share. MIMO&apos;s answers are written by AI and can be wrong, so
        check anything important before relying on it.
      </p>
    ),
  },
  {
    id: "ip",
    title: "Our name, characters and design",
    body: (
      <>
        <p>
          The MIMO name and logo, Mimo and the rest of the crew, the extended family of characters, and the website&apos;s
          design, text and artwork belong to MIMO. You may share screenshots and links to talk about MIMO, but please
          don&apos;t use our characters or branding to sell things or in a way that suggests we&apos;re involved.
        </p>
        <p>All rights not expressly granted in these terms are reserved.</p>
      </>
    ),
  },
  {
    id: "feedback",
    title: "Feedback",
    body: (
      <p>
        We love hearing ideas. If you send us suggestions, we may use them to improve MIMO without owing you anything for
        them.
      </p>
    ),
  },
  {
    id: "links",
    title: "Links to other sites",
    body: (
      <p>
        The site may link to services run by others. We&apos;re not responsible for their content or how they
        handle your data. Their own terms and privacy policies apply.
      </p>
    ),
  },
  {
    id: "availability",
    title: "Availability and changes",
    body: (
      <p>
        We work to keep the site online and accurate, but we can&apos;t promise it will always be available or free of
        errors. We may change, pause or stop parts of the site at any time.
      </p>
    ),
  },
  {
    id: "liability",
    title: "Liability",
    body: (
      <>
        <p>
          The website is provided free of charge. As far as the law allows, we aren&apos;t liable for losses caused by
          using it, or by relying on information on it, unless we caused them through intent or gross negligence.
        </p>
        <p>
          Nothing in these terms limits liability that can&apos;t legally be limited, such as for death or personal injury,
          and nothing affects the rights you have as a consumer under the law of the country where you live.
        </p>
      </>
    ),
  },
  {
    id: "changes",
    title: "Changes to these terms",
    body: (
      <p>
        We&apos;ll update these terms as MIMO grows, and certainly before the app opens. The date at the top shows the latest
        version. If a change matters to you, we&apos;ll say so in the <Link href="/changelog/">changelog</Link>, and for
        account holders we&apos;ll give notice before it applies.
      </p>
    ),
  },
  {
    id: "law",
    title: "Governing law",
    body: (
      <p>
        These terms are governed by the law of the EU member state where MIMO is established. If you&apos;re a consumer,
        you keep the protection of the mandatory laws of the country where you live, and you can bring a claim in the
        courts there. If something goes wrong, please contact us first. Most problems are solved quickest that way.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    body: <p>Questions about these terms? Email {mail}.</p>,
  },
];

export default function Terms() {
  return (
    <LegalPage
      eyebrow="Terms"
      title="Terms of Service"
      who="peanut"
      intro={<p>The ground rules for using MIMO, written to be read rather than skimmed.</p>}
      sections={sections}
    />
  );
}
