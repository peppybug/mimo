import type { Metadata } from "next";
import { Suspense } from "react";
import { ChatApp } from "@/components/chat/ChatApp";
import { Loading } from "@/components/auth/ui";

export const metadata: Metadata = {
  title: "Chat",
  description: "Talk with MIMO.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <Suspense fallback={<Loading label="Opening MIMO…" />}>
      <ChatApp />
    </Suspense>
  );
}
