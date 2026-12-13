import type { Metadata } from "next";
import { PageTransition } from "@/components/site/Page";
import { Profile } from "@/components/dashboard/Profile";

export const metadata: Metadata = { title: "My profile" };

export default function Page() {
  return (
    <PageTransition>
      <Profile />
    </PageTransition>
  );
}
