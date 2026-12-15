import type { Metadata } from "next";
import { PageTransition } from "@/components/site/Page";
import { ApplyPage } from "@/components/impact/ApplyPage";

export const metadata: Metadata = {
  title: "Apply to MIMO Grants",
  description: "Apply to MIMO Grants for small grants, mentorship or MIMO tools for a project that makes a positive difference.",
};

export default function Page() {
  return (
    <PageTransition>
      <ApplyPage
        programme="grants"
        title="Apply for MIMO Grants"
        intro="Tell us about your project, the problem it tackles and who it helps. Support may include a small grant, mentorship or MIMO tools."
        who="lemon"
        tint="bg-[#f4ffd1]"
        eligible={[
          "Individuals and students",
          "Non-profits and community organisations",
          "A project that is underway or ready to start, with a clear positive purpose",
          "Applicants 18 or older. Under 18? A parent, guardian, teacher or school can apply for your project",
        ]}
      />
    </PageTransition>
  );
}
