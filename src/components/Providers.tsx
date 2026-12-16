"use client";

import { MotionConfig } from "motion/react";
import { useEffect, type ReactNode } from "react";
import { LaunchProvider } from "@/components/ui/LaunchDialog";
import { ConsentProvider } from "@/components/consent/Consent";
import { AuthProvider, useAuth } from "@/components/auth/AuthProvider";
import { readPrefs } from "@/lib/preferences";
import { applyTextSize, isTextSize } from "@/lib/textSize";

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

/** A text size saved to the account wins over this browser's, so it follows the person to every device. */
function TextSizeSync() {
  const { profile } = useAuth();
  const raw = (profile?.preferences as Record<string, unknown> | null | undefined)?.textSize;
  useEffect(() => {
    if (!isTextSize(raw)) return;
    applyTextSize(raw);
    window.dispatchEvent(new Event("mimo:textsize"));
  }, [raw]);
  return null;
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <MotionPrefs>
        <TextSizeSync />
        <LaunchProvider>
          <ConsentProvider>{children}</ConsentProvider>
        </LaunchProvider>
      </MotionPrefs>
    </AuthProvider>
  );
}
