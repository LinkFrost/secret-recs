"use client";

import { useEffect, useState } from "react";

import { Confetti } from "~/components/festive/Confetti";
import { cn } from "~/utils/tailwindUtils";

type Phase = "checking" | "wrapped" | "opening" | "open";

type UnwrapGiftProps = {
  storageKey: string;
  defaultOpen: boolean;
  children: React.ReactNode;
};

const OPEN_DELAY_MS = 1100;

const Ribbon = () => (
  <span className="absolute inset-y-0 left-1/2 w-9 -translate-x-1/2 bg-gold" />
);

// Hides the assigned rec behind a wrapped box until the viewer opens it once.
// It is purely presentational: the viewer's own assignment is already in the page.
export const UnwrapGift = ({
  storageKey,
  defaultOpen,
  children,
}: UnwrapGiftProps) => {
  const [phase, setPhase] = useState<Phase>(defaultOpen ? "open" : "checking");

  useEffect(() => {
    if (phase !== "checking") return;

    const timeout = setTimeout(() => {
      let seen = false;

      try {
        seen = localStorage.getItem(storageKey) === "1";
      } catch {}

      setPhase(seen ? "open" : "wrapped");
    }, 0);

    return () => clearTimeout(timeout);
  }, [phase, storageKey]);

  const handleUnwrap = () => {
    try {
      localStorage.setItem(storageKey, "1");
    } catch {}

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPhase("open");

      return;
    }

    setPhase("opening");
    setTimeout(() => setPhase("open"), OPEN_DELAY_MS);
  };

  if (phase === "open") {
    return (
      <div className="animate-[reveal-up_0.5s_ease-out] motion-reduce:animate-none">
        {children}
      </div>
    );
  }

  if (phase === "checking") return <div aria-hidden className="min-h-72" />;

  const isOpening = phase === "opening";

  return (
    <>
      <Confetti active={isOpening} />

      <button
        type="button"
        onClick={handleUnwrap}
        disabled={isOpening}
        aria-label="Unwrap your rec"
        className="group mx-auto flex w-full max-w-sm flex-col items-center gap-6 rounded-2xl py-10 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <div className="relative h-52 w-52 transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-2 motion-reduce:transition-none">
          <div
            className={cn(
              "absolute inset-x-0 bottom-0 h-36 overflow-hidden rounded-xl bg-festive shadow-xl",
              isOpening && "animate-[box-fade_0.5s_0.6s_ease-in_forwards]",
            )}
          >
            <Ribbon />
          </div>

          <div
            className={cn(
              "absolute inset-x-[-0.75rem] top-6 h-14 rounded-lg bg-festive shadow-lg ring-1 ring-black/10",
              isOpening && "animate-[lid-lift_0.7s_ease-in_forwards]",
            )}
          >
            <div className="absolute inset-0 overflow-hidden rounded-lg">
              <Ribbon />
            </div>

            <span className="absolute -top-7 left-1/2 size-10 -translate-x-[115%] -rotate-12 rounded-full border-[6px] border-gold" />

            <span className="absolute -top-7 left-1/2 size-10 translate-x-[15%] rotate-12 rounded-full border-[6px] border-gold" />

            <span className="absolute -top-2 left-1/2 size-5 -translate-x-1/2 rounded-md bg-gold" />
          </div>
        </div>

        <div className="space-y-1 text-center">
          <p className="font-tag text-3xl">Tap to unwrap</p>

          <p className="text-sm text-muted-foreground">
            Your rec is wrapped and waiting.
          </p>
        </div>
      </button>
    </>
  );
};
