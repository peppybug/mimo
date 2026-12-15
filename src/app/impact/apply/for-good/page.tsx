import type { Metadata } from "next";
import { PageTransition } from "@/components/site/Page";
import { ApplyPage } from "@/components/impact/ApplyPage";

export const metadata: Metadata = {
  title: "Apply to MIMO for Good",
  description: "Apply for complimentary MIMO Plus or Pro for your non-profit, charity, community group or educational initiative.",
};

export default function Page() {
  return (
    <PageTransition>
      <ApplyPage
        programme="for_good"
        title="Apply for MIMO for Good"
        intro="Tell us about your organisation and how MIMO could help with the work behind the work. Selected organisations may receive complimentary access to MIMO Plus or Pro."
        who="bean"
        tint="bg-lav"
        eligible={[
          "Non-profit organisations, charities and community groups",
          "Educational initiatives",
          "Social enterprises whose main purpose is social good",
          "Organisations of any size, in any country",
          "Applied for by someone 18 or older who may act for the organisation",
        ]}
      />
    </PageTransition>
  );
}
