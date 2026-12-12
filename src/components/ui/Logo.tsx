import Link from "next/link";

/** The MIMO mark: Mimo's visor and antenna reduced to a glyph. */
export function LogoMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="logo-body" cx="35%" cy="28%" r="80%">
          <stop offset="0" stopColor="#f4f0ff" />
          <stop offset="0.5" stopColor="#b3a6ff" />
          <stop offset="1" stopColor="#6a52ec" />
        </radialGradient>
      </defs>
      <path d="M20 9 C19.6 5.8 21 4 23.6 3.4" fill="none" stroke="#c2b2ff" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="24.4" cy="3.4" r="2.6" fill="#ffc3df" />
      <path d="M20 8 C30 8 35 15.5 35.4 24 C35.8 33 30.6 37.6 20 37.6 C9.4 37.6 4.2 33 4.6 24 C5 15.5 10 8 20 8 Z" fill="url(#logo-body)" />
      <rect x="9.4" y="17" width="21.2" height="13" rx="6.5" fill="#0b0f2c" />
      <ellipse cx="15.6" cy="23.4" rx="1.9" ry="2.6" fill="#cff3ff" />
      <ellipse cx="24.4" cy="23.4" rx="1.9" ry="2.6" fill="#cff3ff" />
    </svg>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`inline-flex items-center gap-2.5 rounded-xl ${className}`} aria-label="MIMO home">
      <LogoMark />
      <span className="font-display text-[1.35rem] font-bold tracking-[0.04em] text-lav-50">MIMO</span>
    </Link>
  );
}
