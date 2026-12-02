const FLAKES = Array.from({ length: 26 });

export default function ChristmasSnow() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      {FLAKES.map((_, i) => (
        <span
          key={i}
          className="xmas-snowflake"
          style={{
            left: `${(i * 37 + 5) % 100}%`,
            fontSize: `${7 + (i % 4) * 4}px`,
            opacity: 0.3 + (i % 5) * 0.12,
            animationDelay: `${(i % 9) * 1.5}s`,
            animationDuration: `${10 + (i % 7) * 2}s`,
          }}
        >
          ❄
        </span>
      ))}
    </div>
  );
}