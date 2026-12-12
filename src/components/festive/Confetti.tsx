"use client";

import { useEffect, useState } from "react";

const PIECES = 56;
const SHOW_MS = 5000;

const COLORS = [
  "var(--festive)",
  "var(--gold)",
  "var(--primary)",
  "oklch(0.75 0.15 235)",
  "white",
];

const rand = (n: number) => {
  const x = Math.sin(n * 78.233) * 43758.5453;

  return x - Math.floor(x);
};

const pieces = Array.from({ length: PIECES }, (_, i) => ({
  x: rand(i) * 100,
  w: 6 + rand(i + 60) * 6,
  h: 8 + rand(i + 120) * 8,
  color: COLORS[i % COLORS.length]!,
  duration: 2.4 + rand(i + 180) * 1.8,
  delay: rand(i + 240) * 0.6,
  drift: (rand(i + 300) - 0.5) * 240,
  spin: 360 + rand(i + 360) * 720,
}));

export const Confetti = ({ active }: { active: boolean }) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!active) return;

    const show = setTimeout(() => setVisible(true), 0);
    const hide = setTimeout(() => setVisible(false), SHOW_MS);

    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, [active]);

  if (!visible) return null;

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[100] overflow-hidden motion-reduce:hidden"
    >
      {pieces.map((piece, i) => (
        <span
          key={i}
          className="confetti-piece"
          style={
            {
              "--x": `${piece.x}%`,
              "--w": `${piece.w}px`,
              "--h": `${piece.h}px`,
              "--c": piece.color,
              "--d": `${piece.duration}s`,
              "--delay": `${piece.delay}s`,
              "--drift": `${piece.drift}px`,
              "--spin": `${piece.spin}deg`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
};
