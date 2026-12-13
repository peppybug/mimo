import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading } from "@/components/auth/ui";
import { PageTransition } from "@/components/site/Page";
import { Callback } from "@/components/auth/pages/Callback";

export const metadata: Metadata = {
  title: "Signing you in…",
  description: "Finishing sign-in to MIMO.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <PageTransition>
      <Suspense fallback={<Loading />}>
        <Callback />
      </Suspense>
    </PageTransition>
  );
}
