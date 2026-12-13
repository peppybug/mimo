import type { Metadata } from "next";
import { Suspense } from "react";
import { PageTransition } from "@/components/site/Page";
import { Overview } from "@/components/dashboard/Overview";

export const metadata: Metadata = { title: "Overview" };

export default function Page() {
  return (
    <PageTransition>
      {/* Overview reads ?welcome=1, and static export needs a Suspense boundary around search params. */}
      <Suspense>
        <Overview />
      </Suspense>
    </PageTransition>
  );
}
