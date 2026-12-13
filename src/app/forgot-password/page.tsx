import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading } from "@/components/auth/ui";
import { PageTransition } from "@/components/site/Page";
import { ForgotPassword } from "@/components/auth/pages/ForgotPassword";

export const metadata: Metadata = {
  title: "Reset your password",
  description: "Get a link to choose a new MIMO password.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <PageTransition>
      <Suspense fallback={<Loading />}>
        <ForgotPassword />
      </Suspense>
    </PageTransition>
  );
}
