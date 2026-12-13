import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading } from "@/components/auth/ui";
import { PageTransition } from "@/components/site/Page";
import { SignIn } from "@/components/auth/pages/SignIn";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your MIMO account.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <PageTransition>
      <Suspense fallback={<Loading />}>
        <SignIn />
      </Suspense>
    </PageTransition>
  );
}
