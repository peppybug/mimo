import Link from "next/link";
import { Creature } from "@/components/mascot/Creature";

/** Mimo, the lead of the crew, as a mark. Its silhouette carries it down to 16px. */
export function LogoMark({ className = "size-9" }: { className?: string }) {
  return <Creature id="mimo" crop className={className} label="" />;
}

export function Logo({ className = "", tone = "ink" }: { className?: string; tone?: "ink" | "white" }) {
  return (
    <Link href="/" className={`inline-flex items-center gap-1.5 rounded-xl ${className}`} aria-label="MIMO home">
      <LogoMark />
      <span className={`font-display text-[1.5rem] leading-none font-extrabold tracking-[-0.03em] ${tone === "white" ? "text-white" : "text-ink"}`}>
        mimo
      </span>
    </Link>
  );
}
