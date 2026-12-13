"use client";

import { MotionConfig } from "motion/react";
import { useEffect, type ReactNode } from "react";
import { LaunchProvider } from "@/components/ui/LaunchDialog";
import { ConsentProvider } from "@/components/consent/Consent";
import { AuthProvider, useAuth } from "@/components/auth/AuthProvider";
import { readPrefs } from "@/lib/preferences";

/**
 * Applies the signed-in person's motion preference: "reduce" calms animations everywhere, on every device they use.
 * Otherwise MIMO follows the device's own reduced-motion setting.
 */
function MotionPrefs({ children }: { children: ReactNode }) {
  const { profile } = useAuth();
  const reduce = readPrefs(profile?.preferences).motion === "reduce";
  useEffect(() => {
    if (reduce) document.documentElement.dataset.motion = "reduce";
    else delete document.documentElement.dataset.motion;
  }, [reduce]);
  return <MotionConfig reducedMotion={reduce ? "always" : "user"}>{children}</MotionConfig>;
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <MotionPrefs>
        <LaunchProvider>
          <ConsentProvider>{children}</ConsentProvider>
        </LaunchProvider>
      </MotionPrefs>
    </AuthProvider>
  );
}
