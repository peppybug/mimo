import type { Metadata } from "next";
import { PageTransition } from "@/components/site/Page";
import { Reviews } from "@/components/dashboard/Reviews";

export const metadata: Metadata = { title: "Reviews" };

export default function Page() {
  return (
    <PageTransition>
      <Reviews />
    </PageTransition>
  );
}
