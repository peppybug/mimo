"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { LaunchProvider } from "@/components/ui/LaunchDialog";
import { ConsentProvider } from "@/components/consent/Consent";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <LaunchProvider>
        <ConsentProvider>{children}</ConsentProvider>
      </LaunchProvider>
    </MotionConfig>
  );
}
