import type { Metadata } from "next";
import { PageTransition } from "@/components/site/Page";
import { Applications } from "@/components/dashboard/Applications";

export const metadata: Metadata = { title: "My applications" };

export default function Page() {
  return (
    <PageTransition>
      <Applications />
    </PageTransition>
  );
}
