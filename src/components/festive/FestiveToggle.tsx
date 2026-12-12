"use client";

import { SnowflakeIcon } from "lucide-react";
import { useSyncExternalStore } from "react";

import { Button } from "~/components/ui/button";
import { cn } from "~/utils/tailwindUtils";

const STORAGE_KEY = "festive";

const subscribe = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);

  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-festive"],
  });

  return () => observer.disconnect();
};

const getSnapshot = () => document.documentElement.dataset.festive !== "off";

const getServerSnapshot = () => true;

export const FestiveToggle = () => {
  const isOn = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const handleToggle = () => {
    const next = isOn ? "off" : "on";

    document.documentElement.dataset.festive = next;

    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {}
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-pressed={isOn}
      onClick={handleToggle}
    >
      <SnowflakeIcon className={cn(isOn && "text-festive")} />

      <span className="sr-only">
        {isOn ? "Turn off festive decorations" : "Turn on festive decorations"}
      </span>
    </Button>
  );
};
