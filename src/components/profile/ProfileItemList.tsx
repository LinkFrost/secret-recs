import Link from "next/link";

import { MediaCover } from "~/components/recommendations/MediaCover";
import { mediaTypeIcons } from "~/components/recommendations/MediaTypeBadge";
import { StarRating } from "~/components/reviews/StarRating";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "~/components/ui/empty";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "~/components/ui/item";
import { type MediaType } from "~/utils/recommendationUtils";

type ProfileItemListProps = {
  items: {
    recommendationId: string;
    eventId: string;
    eventTitle: string;
    title: string;
    type: MediaType;
    imageUrl: string | null;
    score?: number;
  }[];
  emptyMessage: string;
};

export const ProfileItemList = ({
  items,
  emptyMessage,
}: ProfileItemListProps) => {
  if (items.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>Nothing here yet</EmptyTitle>

          <EmptyDescription>{emptyMessage}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <ItemGroup className="gap-2">
      {items.map((item) => {
        const Icon = mediaTypeIcons[item.type];

        return (
          <Item key={item.recommendationId} variant="outline" asChild>
            <Link
              href={`/events/${item.eventId}/recs/${item.recommendationId}`}
            >
              <ItemMedia className="w-10">
                <MediaCover
                  src={item.imageUrl}
                  title={item.title}
                  type={item.type}
                  className="w-10"
                />
              </ItemMedia>

              <ItemContent>
                <ItemTitle>{item.title}</ItemTitle>

                <ItemDescription className="flex items-center gap-1.5">
                  <Icon className="size-3.5" />
                  {item.eventTitle}
                </ItemDescription>
              </ItemContent>

              {item.score !== undefined && (
                <StarRating score={item.score} size="sm" />
              )}
            </Link>
          </Item>
        );
      })}
    </ItemGroup>
  );
};
