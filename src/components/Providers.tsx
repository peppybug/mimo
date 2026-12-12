"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { LaunchProvider } from "@/components/ui/LaunchDialog";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <LaunchProvider>{children}</LaunchProvider>
    </MotionConfig>
  );
}
