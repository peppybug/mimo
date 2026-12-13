import type { Metadata } from "next";
import type { ReactNode } from "react";
import { DashboardShell } from "@/components/dashboard/Shell";

export const metadata: Metadata = {
  title: { template: "%s · Your account · MIMO", default: "Your account" },
  description: "Your MIMO account.",
  robots: { index: false, follow: false },
};

/** Every /account/ page shares the shell: sign-in guard, sidebar and mobile tab bar. */
export default function AccountLayout({ children }: { children: ReactNode }) {
  return <DashboardShell>{children}</DashboardShell>;
}
