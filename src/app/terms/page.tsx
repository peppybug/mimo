import type { Metadata } from "next";
import { LegalPage } from "@/components/site/LegalPage";

export const metadata: Metadata = { title: "Terms" };

export default function Terms() {
  return (
    <LegalPage title="Terms">
      <p>The MIMO terms of service are being written and will be published here before the app opens.</p>
      <p>They&apos;ll cover how the free plan and its fair-use limits work, and what you can expect from us.</p>
    </LegalPage>
  );
}
