import type { Metadata } from "next";
import { PageTransition } from "@/components/site/Page";
import { Settings } from "@/components/dashboard/Settings";

export const metadata: Metadata = { title: "Settings" };

export default function Page() {
  return (
    <PageTransition>
      <Settings />
    </PageTransition>
  );
}
