import type { Metadata } from "next";
import { PageTransition } from "@/components/site/Page";
import { Chats } from "@/components/dashboard/Chats";

export const metadata: Metadata = { title: "My chats" };

export default function Page() {
  return (
    <PageTransition>
      <Chats />
    </PageTransition>
  );
}
