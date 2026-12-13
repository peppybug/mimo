import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, type Section } from "@/components/site/LegalPage";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How MIMO handles personal data: what we collect, why, how long we keep it and the rights you have under the GDPR.",
};

const A = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} className="font-semibold text-purple-deep underline decoration-2 underline-offset-4 hover:text-ink">
    {children}
  </a>
);
const mail = <A href={`mailto:${SITE.email}`}>{SITE.email}</A>;

const sections: Section[] = [
  {
    id: "who",
    title: "Who we are",
    body: (
      <>
        <p>
          MIMO is a free AI assistant built by {SITE.team}, based in the European Union. This policy explains how we
          handle personal data on this website ({SITE.url.replace("https://", "")}) and when you contact us. For that
          data, we are the controller under the EU General Data Protection Regulation (GDPR).
        </p>
        <p>You can reach us about anything in this policy at {mail}.</p>
      </>
    ),
  },
  {
    id: "short",
    title: "The short version",
    body: (
      <ul>
        <li>The MIMO app isn&apos;t open yet. This website has no accounts, no sign-up forms and no newsletter.</li>
        <li>We don&apos;t use analytics, advertising or tracking cookies, and we don&apos;t sell personal data.</li>
        <li>Our hosting provider records technical data such as IP addresses to keep the site running and secure.</li>
        <li>If you email us, we use your message only to reply and help you.</li>
      </ul>
    ),
  },
  {
    id: "collect",
    title: "What we collect and why",
    body: (
      <>
        <h3>Visiting the website</h3>
        <p>
          The site is hosted on GitHub Pages, run by GitHub, Inc. When you visit, GitHub records technical information
          such as your IP address, the page requested, the date and time, and your browser&apos;s user agent. GitHub uses
          this to deliver the site and protect it from abuse. We don&apos;t receive these logs or use them to identify you.
          Legal basis: our legitimate interest in running a secure website (Article 6(1)(f) GDPR).
        </p>
        <p>
          Fonts and images are served from the site itself, so your browser doesn&apos;t contact font services or other
          third parties while you browse.
        </p>
        <h3>Your cookie choice</h3>
        <p>
          We save the choice you make in our cookie notice in your browser&apos;s local storage, so we don&apos;t ask on
          every visit. It never leaves your device. See the <Link href="/cookies/">Cookie Policy</Link> for details.
        </p>
        <h3>When you contact us</h3>
        <p>
          If you email us or use the contact form (which opens your own email app), we receive your email address, your
          name if you include it, and whatever you write. We use it only to answer you, fix problems you report and
          improve MIMO. Legal basis: our legitimate interest in responding to people who contact us, or taking steps you
          ask for (Article 6(1)(f) and (b) GDPR).
        </p>
        <h3>GitHub issues</h3>
        <p>
          If you report a bug or suggest a feature on our public GitHub repository, your post and GitHub username are
          public and are handled under GitHub&apos;s own terms and privacy statement.
        </p>
      </>
    ),
  },
  {
    id: "app",
    title: "The MIMO app",
    body: (
      <p>
        Accounts and the chat app aren&apos;t available yet, so we don&apos;t process any account or conversation data. Before
        they open, we&apos;ll update this policy to explain exactly what the app collects, how long we keep it and which
        providers help us run it. We will not use your conversations for advertising, and we will not sell your personal
        data.
      </p>
    ),
  },
  {
    id: "sharing",
    title: "Who we share data with",
    body: (
      <>
        <p>We only share personal data with service providers that help us run MIMO:</p>
        <ul>
          <li>
            <strong>GitHub, Inc.</strong> hosts this website and our code (see the{" "}
            <A href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">
              GitHub Privacy Statement
            </A>
            ).
          </li>
          <li>
            <strong>Cloudflare, Inc.</strong> routes email sent to our address.
          </li>
          <li>
            <strong>Google LLC</strong> hosts the inbox where those emails arrive.
          </li>
        </ul>
        <p>
          We don&apos;t sell personal data or share it with advertisers. We would only disclose it to authorities if the
          law requires us to.
        </p>
      </>
    ),
  },
  {
    id: "transfers",
    title: "International transfers",
    body: (
      <p>
        GitHub, Cloudflare and Google are based in the United States, so personal data may be processed outside the
        European Economic Area. These transfers rely on the EU–US Data Privacy Framework where the provider is certified
        under it, or on the European Commission&apos;s Standard Contractual Clauses.
      </p>
    ),
  },
  {
    id: "retention",
    title: "How long we keep data",
    body: (
      <ul>
        <li>Emails and support conversations: until your request is resolved, then up to 12 months, unless we need them longer to deal with a legal claim.</li>
        <li>Hosting logs: kept by GitHub for the period set out in its own privacy statement.</li>
        <li>Your cookie choice: on your device for 12 months, or until you clear your browser storage.</li>
      </ul>
    ),
  },
  {
    id: "rights",
    title: "Your rights",
    body: (
      <>
        <p>Under the GDPR you have the right to:</p>
        <ul>
          <li>access the personal data we hold about you and get a copy of it;</li>
          <li>have inaccurate data corrected;</li>
          <li>have your data deleted;</li>
          <li>restrict or object to how we use it, including use based on our legitimate interests;</li>
          <li>receive your data in a portable format;</li>
          <li>withdraw consent at any time, where we rely on it.</li>
        </ul>
        <p>
          To use any of these rights, email {mail} with the subject &ldquo;Privacy request&rdquo;. We&apos;ll reply within one
          month and may ask you to confirm your identity first. You also have the right to complain to the data protection
          authority in the EU country where you live or work, or where you think the problem happened.
        </p>
      </>
    ),
  },
  {
    id: "security",
    title: "Security",
    body: (
      <p>
        The site is served only over HTTPS, and we keep the personal data we handle to a minimum. Only the MIMO team has access
        to our support inbox.
      </p>
    ),
  },
  {
    id: "children",
    title: "Children",
    body: (
      <p>
        This website isn&apos;t aimed at children under 16, and we don&apos;t knowingly collect their personal data. If you
        believe a child has sent us personal data, contact us and we&apos;ll delete it.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: (
      <p>
        We&apos;ll update this policy when MIMO changes, in particular before the app opens. The date at the top shows when it
        last changed, and we&apos;ll note important changes in the <Link href="/changelog/">changelog</Link>.
      </p>
    ),
  },
];

export default function Privacy() {
  return (
    <LegalPage
      eyebrow="Privacy"
      title="Privacy Policy"
      who="pebble"
      intro={<p>Plain language, no surprises. Here&apos;s what happens to your data when you use MIMO.</p>}
      sections={sections}
    />
  );
}
