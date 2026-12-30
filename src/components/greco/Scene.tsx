import bg from "@/assets/greco-bg.jpg.asset.json";

// Fixed positions (no randomness) so the server and the browser draw the same sky.
const FLAKES = Array.from({ length: 36 }, (_, i) => ({
  left: (i * 37) % 100,
  size: 3 + (i % 4) * 2,
  duration: 9 + ((i * 7) % 11),
  delay: -((i * 13) % 17),
  drift: ((i % 5) - 2) * 24,
  opacity: 0.45 + (i % 4) * 0.15,
}));
const STARS = Array.from({ length: 28 }, (_, i) => ({
  left: (i * 53 + 7) % 100,
  top: (i * 29) % 42,
  size: 1.5 + (i % 3),
  duration: 2.2 + (i % 5) * 0.7,
  delay: -((i * 3) % 7),
}));

/** The scenery behind every screen: aurora night, snowy mountains, stars and falling snow. */
export function Scene() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-background">
      <img src={bg.url} alt="" fetchPriority="high" className="h-full w-full object-cover object-[center_62%]" />
      <div className="absolute inset-0 bg-linear-to-b from-background/80 via-background/35 to-background/70" />
      {STARS.map((s, i) => (
        <span
          key={`s${i}`}
          className="star"
          style={{
            left: `${s.left}%`,
            top: `${s.top}%`,
            width: s.size,
            height: s.size,
            animationDuration: `${s.duration}s`,
            animationDelay: `${s.delay}s`,
          }}
        />
      ))}
      {FLAKES.map((f, i) => (
        <span
          key={`f${i}`}
          className="snowflake"
          style={{
            left: `${f.left}%`,
            width: f.size,
            height: f.size,
            opacity: f.opacity,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
            ["--drift" as string]: `${f.drift}px`,
          }}
        />
      ))}
    </div>
  );
}
