"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { useLaunch, type LaunchKind } from "@/components/ui/LaunchDialog";

/** A button that opens the "MIMO isn't open yet" dialog. For use on server pages. */
export function LaunchButton({
  children,
  variant,
  size,
  className,
  kind = "start",
}: {
  kind?: LaunchKind;
  children: ReactNode;
  variant?: "lime" | "ink" | "outline" | "white";
  size?: "md" | "lg";
  className?: string;
}) {
  const launch = useLaunch();
  return (
    <Button variant={variant} size={size} className={className} onClick={() => launch(kind)}>
      {children}
    </Button>
  );
}
