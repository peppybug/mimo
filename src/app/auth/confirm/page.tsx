import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading } from "@/components/auth/ui";
import { PageTransition } from "@/components/site/Page";
import { Confirm } from "@/components/auth/pages/Confirm";

export const metadata: Metadata = {
  title: "Confirming…",
  description: "Confirming your MIMO email link.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <PageTransition>
      <Suspense fallback={<Loading />}>
        <Confirm />
      </Suspense>
    </PageTransition>
  );
}
