import {
  BookOpenIcon,
  ClapperboardIcon,
  Gamepad2Icon,
  SparklesIcon,
  TvIcon,
  type LucideIcon,
} from "lucide-react";

import { Badge } from "~/components/ui/badge";
import { mediaTypeLabels, type MediaType } from "~/utils/recommendationUtils";

export const mediaTypeIcons = {
  movie: ClapperboardIcon,
  show: TvIcon,
  game: Gamepad2Icon,
  book: BookOpenIcon,
  other: SparklesIcon,
} satisfies Record<MediaType, LucideIcon>;

export const MediaTypeBadge = ({ type }: { type: MediaType }) => {
  const Icon = mediaTypeIcons[type];

  return (
    <Badge variant="secondary">
      <Icon />
      {mediaTypeLabels[type]}
    </Badge>
  );
};
