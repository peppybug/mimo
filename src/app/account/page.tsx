import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading } from "@/components/auth/ui";
import { PageTransition } from "@/components/site/Page";
import { Account } from "@/components/auth/pages/Account";

export const metadata: Metadata = {
  title: "Your account",
  description: "Manage your MIMO account.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <PageTransition>
      <Suspense fallback={<Loading />}>
        <Account />
      </Suspense>
    </PageTransition>
  );
}
