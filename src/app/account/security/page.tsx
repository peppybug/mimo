import type { Metadata } from "next";
import { PageTransition } from "@/components/site/Page";
import { Security } from "@/components/dashboard/Security";

export const metadata: Metadata = { title: "Security" };

export default function Page() {
  return (
    <PageTransition>
      <Security />
    </PageTransition>
  );
}
