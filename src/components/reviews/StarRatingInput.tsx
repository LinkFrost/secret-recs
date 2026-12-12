"use client";

import { useState } from "react";

import { StarFill } from "~/components/reviews/StarRating";
import { formatStars, scoreToStars } from "~/utils/reviewUtils";

const MIN_SCORE = 1;
const MAX_SCORE = 10;

type StarRatingInputProps = {
  id: string;
  value: number;
  onChange: (value: number) => void;
  invalid?: boolean;
};

export const StarRatingInput = ({
  id,
  value,
  onChange,
  invalid,
}: StarRatingInputProps) => {
  const [hovered, setHovered] = useState<number | null>(null);

  const shown = hovered ?? value;

  const handleKeyDown = (event: React.KeyboardEvent) => {
    const keys: Record<string, number> = {
      ArrowRight: Math.min(MAX_SCORE, value + 1),
      ArrowUp: Math.min(MAX_SCORE, value + 1),
      ArrowLeft: Math.max(MIN_SCORE, value - 1),
      ArrowDown: Math.max(MIN_SCORE, value - 1),
      Home: MIN_SCORE,
      End: MAX_SCORE,
    };

    const next = keys[event.key];

    if (next === undefined) return;

    event.preventDefault();
    onChange(next);
  };

  return (
    <div className="flex items-center gap-3">
      <div
        id={id}
        role="slider"
        tabIndex={0}
        aria-label="Rating"
        aria-invalid={invalid}
        aria-valuemin={scoreToStars(MIN_SCORE)}
        aria-valuemax={scoreToStars(MAX_SCORE)}
        aria-valuenow={value ? scoreToStars(value) : undefined}
        aria-valuetext={
          value ? `${scoreToStars(value)} out of 5 stars` : "Not rated"
        }
        onKeyDown={handleKeyDown}
        onMouseLeave={() => setHovered(null)}
        className="inline-flex gap-1 rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        {[1, 2, 3, 4, 5].map((star) => (
          <span key={star} className="relative inline-block">
            <StarFill
              size="lg"
              fill={Math.min(1, Math.max(0, scoreToStars(shown) - (star - 1)))}
            />

            <button
              type="button"
              tabIndex={-1}
              aria-hidden
              className="absolute inset-y-0 left-0 w-1/2 cursor-pointer"
              onMouseEnter={() => setHovered(star * 2 - 1)}
              onClick={() => onChange(star * 2 - 1)}
            />

            <button
              type="button"
              tabIndex={-1}
              aria-hidden
              className="absolute inset-y-0 right-0 w-1/2 cursor-pointer"
              onMouseEnter={() => setHovered(star * 2)}
              onClick={() => onChange(star * 2)}
            />
          </span>
        ))}
      </div>

      <span className="text-sm text-muted-foreground">
        {value ? formatStars(value) : "Not rated"}
      </span>
    </div>
  );
};
