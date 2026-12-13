import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading } from "@/components/auth/ui";
import { PageTransition } from "@/components/site/Page";
import { SignUp } from "@/components/auth/pages/SignUp";

export const metadata: Metadata = {
  title: "Create your account",
  description: "Create a free MIMO account.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <PageTransition>
      <Suspense fallback={<Loading />}>
        <SignUp />
      </Suspense>
    </PageTransition>
  );
}
