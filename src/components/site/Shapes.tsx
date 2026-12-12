/** Organic shapes used across the page. They inherit colour from `currentColor`. */

const blobs = {
  1: "M421 86c58 50 79 139 60 218-19 80-79 150-161 175-82 26-186 7-246-55C14 361-2 260 22 180 46 99 110 38 193 21c84-18 170 15 228 65Z",
  2: "M392 64c56 34 96 98 92 166-4 69-52 142-116 186-64 44-145 59-214 27C85 411 28 334 18 254 8 174 44 91 108 47c63-44 228-17 284 17Z",
  3: "M436 112c42 64 46 150 8 218-38 69-117 120-202 128-86 9-178-26-218-92-40-67-27-165 21-232C93 66 172 30 254 30s140 18 182 82Z",
};

export function Blob({ className = "", variant = 1 }: { className?: string; variant?: 1 | 2 | 3 }) {
  return (
    <svg aria-hidden viewBox="0 0 500 500" className={className} preserveAspectRatio="xMidYMid meet">
      <path d={blobs[variant]} fill="currentColor" />
    </svg>
  );
}

export function Squiggle({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 80 30" className={className}>
      <path d="M4 18c8-12 16-12 22 0s14 12 22 0 14-12 22 0" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

/** A soft wave that joins two bands of colour. `className` sets the colour of the band below. */
export function Wave({ className = "", flip = false }: { className?: string; flip?: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 1440 80"
      preserveAspectRatio="none"
      className={`block h-[40px] w-full sm:h-[64px] ${flip ? "rotate-180" : ""} ${className}`}
    >
      <path d="M0 48C180 8 360 0 540 22s360 54 540 44 270-36 360-48v62H0Z" fill="currentColor" />
    </svg>
  );
}
