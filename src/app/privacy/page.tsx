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
        <li>You can create a free MIMO account. We keep only what an account needs: your email, a hashed password and the name and avatar you choose.</li>
        <li>MIMO Chat is in private testing. If you use it, we store your conversations and the files you attach so you can come back to them, and we send them to the AI provider that writes the answer. You can delete any conversation at any time, or delete your account to remove everything. There&apos;s no newsletter.</li>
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
      </>
    ),
  },
  {
    id: "account",
    title: "Your MIMO account",
    body: (
      <>
        <p>When you create an account, we process:</p>
        <ul>
          <li>your email address, to sign you in, confirm it&apos;s really yours and send account emails (confirmation, password reset, security notices);</li>
          <li>your password, which is stored only as a one-way hash. Nobody at MIMO can see it;</li>
          <li>the display name and avatar you pick, and your plan (MIMO Free for everyone today);</li>
          <li>when you created the account, confirmed your email, agreed to our terms and last signed in;</li>
          <li>if you sign in with Google, the name and email Google shares with us;</li>
          <li>technical data the sign-in service records for security, such as IP addresses in its logs.</li>
        </ul>
        <p>
          Legal basis: providing the account you asked for (Article 6(1)(b) GDPR), and our legitimate interest in keeping
          accounts secure and preventing abuse (Article 6(1)(f)).
        </p>
        <p>
          To keep you signed in, your browser stores a session token (see the <Link href="/cookies/">Cookie Policy</Link>).
          You can delete your account at any time from your account page. That removes your account and profile straight
          away; see &ldquo;How long we keep data&rdquo; for what can remain for a short time.
        </p>
        <h3>The chat app</h3>
        <p>
          MIMO Chat is open to a small group of testers. When you use it, we process:
        </p>
        <ul>
          <li>your messages and MIMO&apos;s answers, and the titles of your conversations;</li>
          <li>files you attach (images, PDFs and text files), stored in a private folder only your account can read;</li>
          <li>
            usage records for each answer: when it happened, which AI model wrote it, how many tokens it used and what it
            cost us. We use these to apply fair-use limits and keep costs under control.
          </li>
        </ul>
        <p>
          We store this so your conversations are available on every device you sign in on (legal basis: performing our
          contract with you). To write an answer, we send your message, the earlier part of the conversation and the files
          in it to the AI provider whose model answers (see &ldquo;Who we share data with&rdquo;). The model doesn&apos;t
          get your email address or password.
        </p>
        <p>
          We don&apos;t read your conversations, except when you ask us to help with a specific problem or when we must to
          deal with abuse or a legal obligation. We will not use your conversations for advertising, and we will not sell
          your personal data. Answers are written by AI and can be wrong.
        </p>
      </>
    ),
  },
  {
    id: "impact",
    title: "MIMO Impact applications",
    body: (
      <>
        <p>If you apply to MIMO for Good or MIMO Grants, we process:</p>
        <ul>
          <li>your answers on the application form, including your name, your country and, for organisations, the organisation&apos;s details;</li>
          <li>the email address on your MIMO account, as the contact address for the application;</li>
          <li>messages between you and MIMO about the application, the application&apos;s status and its review history.</li>
        </ul>
        <p>
          We use this only to review your application, contact you about it and, if it&apos;s approved, arrange the
          support (legal basis: taking steps at your request, Article 6(1)(b) GDPR, and our legitimate interest in running
          the programmes fairly, Article 6(1)(f)). Applications are read by people on the MIMO team who have been given
          reviewer access; nothing is decided automatically. Reviewers&apos; internal notes about an application aren&apos;t
          shown to the applicant. Application data is never used for advertising, never sold and never used to train AI
          models. It&apos;s stored with our database provider, like your account.
        </p>
        <p>
          Please don&apos;t include sensitive information, such as health details, or personal details about children,
          in an application. More detail is in the <Link href="/impact/guidelines/#data">MIMO Impact guidelines</Link>.
        </p>
      </>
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
            <strong>GitHub, Inc.</strong> hosts this website (see the{" "}
            <A href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">
              GitHub Privacy Statement
            </A>
            ).
          </li>
          <li>
            <strong>Supabase, Inc.</strong> runs our account sign-in and the database that holds your profile (see the{" "}
            <A href="https://supabase.com/privacy">Supabase Privacy Policy</A>). We store this data in an EU data centre.
          </li>
          <li>
            <strong>Sendinblue SAS (Brevo)</strong>, based in France, delivers our account emails (confirmation, password
            reset and security notices). It receives your email address and the content of those emails.
          </li>
          <li>
            <strong>Google LLC</strong>, only if you choose &ldquo;Continue with Google&rdquo;, to confirm who you are.
          </li>
          <li>
            <strong>Anthropic, PBC</strong> provides the AI models (Claude) that write MIMO Chat&apos;s answers and titles.
            It receives the content described under &ldquo;The chat app&rdquo; for each answer. Under its commercial terms it
            doesn&apos;t use this data to train its models (see the{" "}
            <A href="https://www.anthropic.com/legal/privacy">Anthropic Privacy Policy</A>). If we add models from other AI
            providers, we&apos;ll list them here first.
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
        GitHub, Supabase, Anthropic, Cloudflare and Google are based in the United States, so personal data may be processed outside the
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
        <li>Your account and profile: for as long as you keep your account. When you delete it, they&apos;re removed immediately.</li>
        <li>Your conversations and attached files: until you delete the conversation or your account. Deleting a conversation removes its messages and files immediately. Usage records (when an answer was written, which model wrote it, how many tokens it used and what it cost, never what was said) stay linked to your account until you delete the account. Deleting your account removes your conversations, files and usage records. What stays is an anonymous line per AI request (when it happened, what it cost and whether it worked), with no link to you and no content, so that spending limits stay accurate. AI providers may keep the requests they receive for a limited period under their own terms, for example to detect abuse.</li>
        <li>MIMO Impact applications: open applications until there&apos;s a decision. Applications that aren&apos;t selected are deleted automatically 12 months after the decision, approved ones 24 months after it. You can withdraw an application at any time, which deletes it immediately, and deleting your account deletes your applications.</li>
        <li>After deletion: our providers&apos; security logs and encrypted backups can still contain your data for a limited time (normally up to 90 days) until they&apos;re overwritten. Emails you sent us follow the support rule above.</li>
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
        The site is served only over HTTPS, and we keep the personal data we handle to a minimum. Passwords are stored only
        as hashes, database rules make sure each account can read and change only its own profile, and only the MIMO team
        has access to our support inbox and account systems.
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
      who="tofu"
      updated="15 December 2026"
      intro={<p>Plain language, no surprises. Here&apos;s what happens to your data when you use MIMO.</p>}
      sections={sections}
    />
  );
}
