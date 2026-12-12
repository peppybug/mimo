import Link from "next/link";

/** Mimo reduced to an icon: bubble body, two eyes, lime sprout. Works down to 16px. */
export function LogoMark({ className = "size-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <path d="M20 10.5V6.5" stroke="#86B800" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M20 7C17 7 14.8 5.3 14.4 2.6 17.3 2.3 19.7 4.2 20 7Z" fill="#C6FF00" />
      <path d="M20 6.8C21.8 3.8 24.8 2.8 27.2 4 26 6.8 22.7 7.6 20 6.8Z" fill="#C6FF00" />
      <path d="M20 9.5C30 9.5 35 15.2 35 22.2 35 29.6 29.3 34.6 20 34.6 17.6 34.6 15.4 34.2 13.5 33.4L8.4 35.6 9.6 30.8C6.6 28.4 5 25.5 5 22.2 5 15.2 10 9.5 20 9.5Z" fill="#A78BFA" />
      <ellipse cx="15.7" cy="21.8" rx="2.3" ry="3" fill="#201633" />
      <ellipse cx="24.3" cy="21.8" rx="2.3" ry="3" fill="#201633" />
      <circle cx="16.4" cy="20.8" r=".9" fill="#fff" />
      <circle cx="25" cy="20.8" r=".9" fill="#fff" />
    </svg>
  );
}

export function Logo({ className = "", tone = "ink" }: { className?: string; tone?: "ink" | "white" }) {
  return (
    <Link href="/" className={`inline-flex items-center gap-2 rounded-xl ${className}`} aria-label="MIMO home">
      <LogoMark />
      <span className={`font-display text-[1.5rem] leading-none font-extrabold tracking-[-0.03em] ${tone === "white" ? "text-white" : "text-ink"}`}>
        mimo
      </span>
    </Link>
  );
}
