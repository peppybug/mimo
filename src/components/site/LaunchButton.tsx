"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { useLaunch } from "@/components/ui/LaunchDialog";

/** A button that opens the "MIMO isn't open yet" dialog. For use on server pages. */
export function LaunchButton({
  children,
  variant,
  size,
  className,
}: {
  children: ReactNode;
  variant?: "lime" | "ink" | "outline" | "white";
  size?: "md" | "lg";
  className?: string;
}) {
  const launch = useLaunch();
  return (
    <Button variant={variant} size={size} className={className} onClick={() => launch("start")}>
      {children}
    </Button>
  );
}
