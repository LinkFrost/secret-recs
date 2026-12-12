"use client";

import { ArrowRightIcon, LayoutGridIcon, LinkIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { MediaCover } from "~/components/recommendations/MediaCover";
import { MediaTypeBadge } from "~/components/recommendations/MediaTypeBadge";
import { StarRating } from "~/components/reviews/StarRating";
import { Card, CardContent } from "~/components/ui/card";
import { Item, ItemContent, ItemTitle } from "~/components/ui/item";
import { ToggleGroup, ToggleGroupItem } from "~/components/ui/toggle-group";
import { UserChip } from "~/components/users/UserChip";
import { type MediaType } from "~/utils/recommendationUtils";
import { getDisplayName, type PublicUser } from "~/utils/userUtils";

type RevealItem = {
  recommendation: {
    id: string;
    title: string;
    type: MediaType;
    imageUrl: string | null;
    releaseYear: number | null;
  };
  recommender: PublicUser;
  assignee: PublicUser;
  score: number | null;
};

type RevealViewProps = {
  eventId: string;
  items: RevealItem[];
};

// Follows the ring: each assignee is the recommender of the next item.
const orderAsChain = (items: RevealItem[]) => {
  const first = items[0];

  if (!first) return [];

  const byRecommender = new Map(
    items.map((item) => [item.recommender.id, item]),
  );

  const chain = [first];

  for (let next = byRecommender.get(first.assignee.id); next;) {
    if (next === first) break;

    chain.push(next);
    next = byRecommender.get(next.assignee.id);
  }

  return chain;
};

export const RevealView = ({ eventId, items }: RevealViewProps) => {
  const [view, setView] = useState("grid");

  const href = (item: RevealItem) =>
    `/events/${eventId}/recs/${item.recommendation.id}`;

  return (
    <div className="space-y-4">
      <ToggleGroup
        type="single"
        variant="outline"
        value={view}
        onValueChange={(value) => value && setView(value)}
      >
        <ToggleGroupItem value="grid" aria-label="Grid view">
          <LayoutGridIcon />
          Grid
        </ToggleGroupItem>

        <ToggleGroupItem value="chain" aria-label="Chain view">
          <LinkIcon />
          Chain
        </ToggleGroupItem>
      </ToggleGroup>

      {view === "grid" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <Card
              key={item.recommendation.id}
              className="relative transition-shadow focus-within:ring-2 hover:ring-2 hover:ring-ring/40"
            >
              <CardContent className="space-y-3">
                <MediaCover
                  src={item.recommendation.imageUrl}
                  title={item.recommendation.title}
                  type={item.recommendation.type}
                  className="mx-auto w-32"
                />

                <div className="space-y-1">
                  <Link
                    href={href(item)}
                    className="font-display text-lg font-semibold after:absolute after:inset-0"
                  >
                    {item.recommendation.title}
                  </Link>

                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MediaTypeBadge type={item.recommendation.type} />

                    {item.recommendation.releaseYear}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1 text-sm">
                  <span className="max-w-full truncate">
                    {getDisplayName(item.recommender)}
                  </span>

                  <ArrowRightIcon className="size-3.5 text-muted-foreground" />

                  <span className="max-w-full truncate">
                    {getDisplayName(item.assignee)}
                  </span>
                </div>

                {item.score !== null ? (
                  <StarRating score={item.score} />
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Not reviewed yet
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {orderAsChain(items).map((item) => (
            <Item key={item.recommendation.id} variant="outline">
              <ItemContent>
                <ItemTitle className="flex-wrap">
                  <UserChip user={item.recommender} />

                  <span className="font-normal text-muted-foreground">
                    recommended
                  </span>

                  <Link href={href(item)} className="hover:text-primary">
                    {item.recommendation.title}
                  </Link>

                  <ArrowRightIcon className="size-4 text-muted-foreground" />

                  <UserChip user={item.assignee} />
                </ItemTitle>
              </ItemContent>

              {item.score !== null && (
                <StarRating score={item.score} size="sm" />
              )}
            </Item>
          ))}
        </div>
      )}
    </div>
  );
};
