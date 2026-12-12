import Image from "next/image";

import { mediaTypeIcons } from "~/components/recommendations/MediaTypeBadge";
import {
  isOptimizedImageHost,
  type MediaType,
} from "~/utils/recommendationUtils";
import { cn } from "~/utils/tailwindUtils";

type MediaCoverProps = {
  src: string | null;
  title: string;
  type: MediaType;
  className?: string;
};

// A plain box rather than Radix's AspectRatio, which applies className to an
// inner element and so ignores width classes like `w-8`.
export const MediaCover = ({
  src,
  title,
  type,
  className,
}: MediaCoverProps) => {
  const Icon = mediaTypeIcons[type];

  return (
    <div
      className={cn(
        "relative aspect-[2/3] w-full shrink-0 overflow-hidden rounded-lg bg-muted",
        className,
      )}
    >
      {src ? (
        <Image
          src={src}
          alt={`Cover for ${title}`}
          fill
          sizes="(min-width: 1024px) 280px, 50vw"
          unoptimized={!isOptimizedImageHost(src)}
          className="object-cover"
        />
      ) : (
        <div className="flex size-full items-center justify-center text-muted-foreground">
          <Icon className="size-1/2 max-h-10 max-w-10" />
        </div>
      )}
    </div>
  );
};
