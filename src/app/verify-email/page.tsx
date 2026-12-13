import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading } from "@/components/auth/ui";
import { PageTransition } from "@/components/site/Page";
import { VerifyEmail } from "@/components/auth/pages/VerifyEmail";

export const metadata: Metadata = {
  title: "Confirm your email",
  description: "Confirm the email address for your MIMO account.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <PageTransition>
      <Suspense fallback={<Loading />}>
        <VerifyEmail />
      </Suspense>
    </PageTransition>
  );
}
