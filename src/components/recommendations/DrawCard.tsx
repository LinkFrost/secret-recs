import { EyeOffIcon } from "lucide-react";
import Link from "next/link";

import { MediaCover } from "~/components/recommendations/MediaCover";
import { MediaTypeBadge } from "~/components/recommendations/MediaTypeBadge";
import { StarRating } from "~/components/reviews/StarRating";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { UserChip } from "~/components/users/UserChip";
import { type getMyDraw } from "~/server/recommendations/queries";

type Draw = NonNullable<Awaited<ReturnType<typeof getMyDraw>>>;

type DrawCardProps = {
  eventId: string;
  draw: Draw;
};

export const DrawCard = ({ eventId, draw }: DrawCardProps) => {
  const { recommendation, review, recommender } = draw;

  return (
    <Card>
      <CardContent className="grid gap-6 sm:grid-cols-[200px_1fr]">
        <MediaCover
          src={recommendation.imageUrl}
          title={recommendation.title}
          type={recommendation.type}
          className="mx-auto w-40 sm:w-full"
        />

        <div className="space-y-4">
          <div className="space-y-2">
            <MediaTypeBadge type={recommendation.type} />

            <h2 className="font-display text-2xl font-semibold">
              {recommendation.title}
            </h2>

            <p className="text-sm text-muted-foreground">
              {[recommendation.releaseYear, recommendation.creator]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>

          {recommendation.recommendationReason && (
            <blockquote className="line-clamp-4 border-l-2 pl-3 text-sm italic">
              {recommendation.recommendationReason}
            </blockquote>
          )}

          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            Recommended by
            {recommender ? (
              <UserChip user={recommender} />
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <EyeOffIcon className="size-4" />
                Secret
              </span>
            )}
          </p>

          {review && (
            <div className="flex items-center gap-2">
              <span className="text-sm">Your rating</span>

              <StarRating score={review.score} />
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link href={`/events/${eventId}/recs/${recommendation.id}`}>
                View full recommendation
              </Link>
            </Button>

            <Button asChild>
              <Link href={`/events/${eventId}/review`}>
                {review ? "Edit review" : "Write review"}
              </Link>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
