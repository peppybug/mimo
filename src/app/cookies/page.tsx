import type { Metadata } from "next";
import Link from "next/link";
import { CookieSettingsButton } from "@/components/consent/Consent";
import { LegalPage, type Section } from "@/components/site/LegalPage";
import { buttonClass } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Cookie Policy",
  description: "What MIMO stores in your browser (very little) and how to change your choice.",
};

const sections: Section[] = [
  {
    id: "short",
    title: "The short version",
    body: (
      <p>
        MIMO doesn&apos;t use advertising cookies, tracking pixels or analytics. The only thing we store in your browser is
        the choice you make in our cookie notice, so we don&apos;t ask again on every visit.
      </p>
    ),
  },
  {
    id: "what",
    title: "What cookies and similar technologies are",
    body: (
      <p>
        Cookies are small files a website saves in your browser. &ldquo;Local storage&rdquo; works in a similar way. EU
        rules (the ePrivacy Directive) say a site needs your consent before it stores anything that isn&apos;t strictly
        necessary for the service you asked for.
      </p>
    ),
  },
  {
    id: "list",
    title: "What we store",
    body: (
      <div className="-mx-1 overflow-x-auto">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Type</th>
              <th>Purpose</th>
              <th>Kept for</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <code>mimo-consent</code>
              </td>
              <td>Local storage, strictly necessary</td>
              <td>Remembers your cookie choice</td>
              <td>12 months, or until you clear it</td>
            </tr>
            <tr>
              <td>
                <code>mimo-auth</code>
              </td>
              <td>Local storage, strictly necessary</td>
              <td>Keeps you signed in to your MIMO account. Only set when you sign in</td>
              <td>Until you sign out (the token inside renews itself while you use MIMO)</td>
            </tr>
            <tr>
              <td>
                <code>mimo-auth-code-verifier</code>
              </td>
              <td>Local storage, strictly necessary</td>
              <td>A one-time security code that protects sign-in links and Google sign-in</td>
              <td>Removed once the sign-in finishes</td>
            </tr>
          </tbody>
        </table>
      </div>
    ),
  },
  {
    id: "optional",
    title: "Optional categories",
    body: (
      <p>
        The cookie settings include an &ldquo;Analytics&rdquo; option. Nothing uses it today. If we ever add analytics, it
        will only run for people who switched it on, and we&apos;ll list it on this page before it goes live.
      </p>
    ),
  },
  {
    id: "third",
    title: "Third parties",
    body: (
      <p>
        We don&apos;t embed third-party trackers, social media widgets or ads. Our fonts and images are served from this site.
        Our host, GitHub Pages, keeps server logs as described in our <Link href="/privacy/">Privacy Policy</Link>, but it
        doesn&apos;t set cookies on this site.
      </p>
    ),
  },
  {
    id: "change",
    title: "Changing your choice",
    body: (
      <>
        <p>
          You can change your choice at any time with the button below or from &ldquo;Cookie settings&rdquo; in the footer.
          You can also clear the site&apos;s storage in your browser settings, and we&apos;ll ask again.
        </p>
        <CookieSettingsButton className={buttonClass({ variant: "ink", className: "mt-2" })} />
      </>
    ),
  },
];

export default function Cookies() {
  return (
    <LegalPage
      eyebrow="Cookies"
      title="Cookie Policy"
      who="scoop"
      intro={<p>Spoiler: there&apos;s almost nothing to see here, and that&apos;s on purpose.</p>}
      sections={sections}
    />
  );
}
