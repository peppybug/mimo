import type { Metadata } from "next";
import { LegalPage } from "@/components/site/LegalPage";

export const metadata: Metadata = { title: "Privacy" };

export default function Privacy() {
  return (
    <LegalPage title="Privacy">
      <p>MIMO isn&apos;t open yet, and this website doesn&apos;t ask for or store any personal information.</p>
      <p>
        Our full privacy policy will be published here before accounts open. It will explain, in plain language, what we
        collect, why, and how you stay in control of your data.
      </p>
    </LegalPage>
  );
}
