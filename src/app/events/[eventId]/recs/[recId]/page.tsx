import { ExternalLinkIcon, LockIcon } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PageBreadcrumb } from "~/components/layout/PageBreadcrumb";
import { MarkdownContent } from "~/components/markdown/MarkdownContent";
import { MediaCover } from "~/components/recommendations/MediaCover";
import { MediaTypeBadge } from "~/components/recommendations/MediaTypeBadge";
import { StarRating } from "~/components/reviews/StarRating";
import { Button } from "~/components/ui/button";
import { Separator } from "~/components/ui/separator";
import { UserChip } from "~/components/users/UserChip";
import { requirePageUser } from "~/server/auth/currentUser";
import { getRecommendationForViewer } from "~/server/recommendations/queries";
import { formatDate } from "~/utils/dateUtils";
import { isUuid } from "~/utils/routeUtils";
import { mediaSourceLabels } from "~/utils/recommendationUtils";

export const metadata: Metadata = { title: "Recommendation" };

export default async function RecommendationPage(
  props: PageProps<"/events/[eventId]/recs/[recId]">,
) {
  const { eventId, recId } = await props.params;

  if (!isUuid(eventId) || !isUuid(recId)) notFound();

  const user = await requirePageUser();
  const data = await getRecommendationForViewer(eventId, recId, user.id);

  if (!data) notFound();

  const { event, recommendation, role, recommender, assignee, review } = data;

  const isRevealed = event.recommendersRevealedAt !== null;

  const externalLabel = recommendation.externalSource
    ? mediaSourceLabels[recommendation.externalSource]
    : null;

  return (
    <div className="space-y-6">
      <PageBreadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: event.title, href: `/events/${eventId}` },
          { label: recommendation.title },
        ]}
      />

      <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
        <div className="mx-auto w-48 lg:sticky lg:top-24 lg:w-full lg:self-start">
          <MediaCover
            src={recommendation.imageUrl}
            title={recommendation.title}
            type={recommendation.type}
          />
        </div>

        <div className="space-y-6">
          <div className="space-y-3">
            <MediaTypeBadge type={recommendation.type} />

            <h1 className="text-3xl font-semibold md:text-4xl">
              {recommendation.title}
            </h1>

            <p className="flex flex-wrap items-center gap-2 text-muted-foreground">
              {[recommendation.releaseYear, recommendation.creator]
                .filter(Boolean)
                .join(" · ")}

              {recommendation.url && (
                <Button asChild variant="outline" size="sm">
                  <a
                    href={recommendation.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {externalLabel ? `View on ${externalLabel}` : "Open link"}
                    <ExternalLinkIcon />
                  </a>
                </Button>
              )}
            </p>
          </div>

          {recommendation.recommendationReason && (
            <section className="space-y-2">
              <h2 className="text-xl font-semibold">Why it was recommended</h2>

              <blockquote className="border-l-2 pl-4 italic">
                {recommendation.recommendationReason}
              </blockquote>
            </section>
          )}

          {recommendation.descriptionMd && (
            <section className="space-y-2">
              <h2 className="text-xl font-semibold">About</h2>

              <MarkdownContent>{recommendation.descriptionMd}</MarkdownContent>
            </section>
          )}

          <Separator />

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            <span className="flex items-center gap-2">
              Recommended by
              {recommender ? <UserChip user={recommender} /> : "🤫 Secret"}
            </span>

            {assignee && (
              <span className="flex items-center gap-2">
                Drawn by
                <UserChip user={assignee} />
              </span>
            )}
          </div>

          <section className="space-y-3">
            {review ? (
              <>
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-xl font-semibold">
                    {role === "assignee" ? "Your review" : "Review"}
                  </h2>

                  <StarRating score={review.score} />

                  <span className="text-sm text-muted-foreground">
                    {formatDate(review.reviewedAt)}
                  </span>
                </div>

                {review.reviewMd && (
                  <MarkdownContent>{review.reviewMd}</MarkdownContent>
                )}

                {role === "assignee" && (
                  <Button asChild variant="outline">
                    <Link href={`/events/${eventId}/review`}>Edit review</Link>
                  </Button>
                )}
              </>
            ) : role === "assignee" ? (
              <>
                <h2 className="text-xl font-semibold">Your review</h2>

                <Button asChild>
                  <Link href={`/events/${eventId}/review`}>
                    Write your review
                  </Link>
                </Button>
              </>
            ) : isRevealed ? (
              <p className="text-sm text-muted-foreground">Not reviewed yet.</p>
            ) : (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <LockIcon className="size-4" />
                Reviews are revealed when the host reveals everyone.
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
