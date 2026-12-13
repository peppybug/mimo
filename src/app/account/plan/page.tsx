import type { Metadata } from "next";
import { PageTransition } from "@/components/site/Page";
import { PlanSection } from "@/components/dashboard/PlanSection";

export const metadata: Metadata = { title: "My plan" };

export default function Page() {
  return (
    <PageTransition>
      <PlanSection />
    </PageTransition>
  );
}
