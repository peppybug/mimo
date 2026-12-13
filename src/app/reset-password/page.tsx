import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading } from "@/components/auth/ui";
import { PageTransition } from "@/components/site/Page";
import { ResetPassword } from "@/components/auth/pages/ResetPassword";

export const metadata: Metadata = {
  title: "Choose a new password",
  description: "Choose a new password for your MIMO account.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <PageTransition>
      <Suspense fallback={<Loading />}>
        <ResetPassword />
      </Suspense>
    </PageTransition>
  );
}
