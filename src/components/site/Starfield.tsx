/** Deterministic star field: same stars on server and client, a few twinkle. */
function rand(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const r = rand(42);
const stars = Array.from({ length: 70 }, (_, i) => ({
  x: +(r() * 100).toFixed(2),
  y: +(r() * 78).toFixed(2),
  size: r() < 0.12 ? 1.6 : r() < 0.5 ? 1.1 : 0.7,
  twinkle: i % 6 === 0,
  delay: +(r() * 4).toFixed(2),
}));

export function Starfield({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden className={className} preserveAspectRatio="none">
      {stars.map((s, i) => (
        <circle
          key={i}
          cx={`${s.x}%`}
          cy={`${s.y}%`}
          r={s.size}
          fill={i % 9 === 0 ? "#ffc3df" : i % 4 === 0 ? "#cff3ff" : "#ece6ff"}
          opacity={s.twinkle ? undefined : 0.55}
          className={s.twinkle ? "animate-twinkle" : undefined}
          style={s.twinkle ? { animationDelay: `${s.delay}s` } : undefined}
        />
      ))}
    </svg>
  );
}
