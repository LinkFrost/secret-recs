const FLAKES = 32;

const rand = (n: number) => {
  const x = Math.sin(n * 12.9898) * 43758.5453;

  return x - Math.floor(x);
};

export const Snowfall = () => (
  <div
    aria-hidden
    className="pointer-events-none fixed inset-0 z-30 hidden overflow-hidden motion-reduce:hidden festive:block"
  >
    {Array.from({ length: FLAKES }, (_, i) => (
      <span
        key={i}
        className="snowflake"
        style={
          {
            "--x": `${rand(i) * 100}%`,
            "--s": `${3 + rand(i + 50) * 4}px`,
            "--d": `${14 + rand(i + 100) * 14}s`,
            "--delay": `-${rand(i + 150) * 24}s`,
            "--drift": `${(rand(i + 200) - 0.5) * 140}px`,
          } as React.CSSProperties
        }
      />
    ))}
  </div>
);
