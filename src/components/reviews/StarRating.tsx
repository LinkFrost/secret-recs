import { StarIcon } from "lucide-react";

import { cn } from "~/utils/tailwindUtils";
import { scoreToStars } from "~/utils/reviewUtils";

const sizes = {
  sm: "size-4",
  md: "size-5",
  lg: "size-8",
};

type StarFillProps = {
  fill: number;
  size: keyof typeof sizes;
};

export const StarFill = ({ fill, size }: StarFillProps) => (
  <span className={cn("relative inline-block", sizes[size])}>
    <StarIcon className="absolute inset-0 size-full text-muted-foreground/40" />

    <span
      className="absolute inset-y-0 left-0 overflow-hidden"
      style={{ width: `${fill * 100}%` }}
    >
      <StarIcon className={cn("fill-gold text-gold", sizes[size])} />
    </span>
  </span>
);

type StarRatingProps = {
  score: number;
  size?: keyof typeof sizes;
  className?: string;
};

export const StarRating = ({
  score,
  size = "md",
  className,
}: StarRatingProps) => {
  const stars = scoreToStars(score);

  return (
    <span
      role="img"
      aria-label={`${stars} out of 5 stars`}
      className={cn("inline-flex items-center gap-0.5", className)}
    >
      {[0, 1, 2, 3, 4].map((index) => (
        <StarFill
          key={index}
          size={size}
          fill={Math.min(1, Math.max(0, stars - index))}
        />
      ))}
    </span>
  );
};
