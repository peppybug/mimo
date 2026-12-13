"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";
import { LaunchProvider } from "@/components/ui/LaunchDialog";
import { ConsentProvider } from "@/components/consent/Consent";
import { AuthProvider } from "@/components/auth/AuthProvider";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <LaunchProvider>
          <ConsentProvider>{children}</ConsentProvider>
        </LaunchProvider>
      </AuthProvider>
    </MotionConfig>
  );
}
