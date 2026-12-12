import { type Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { PageBreadcrumb } from "~/components/layout/PageBreadcrumb";
import { MediaSummary } from "~/components/recommendations/MediaSummary";
import { ReviewForm } from "~/components/reviews/ReviewForm";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { requirePageUser } from "~/server/auth/currentUser";
import { getEventPageData } from "~/server/events/queries";
import { getMyDraw } from "~/server/recommendations/queries";
import { isUuid } from "~/utils/routeUtils";

export const metadata: Metadata = { title: "Write a review" };

export default async function ReviewPage(
  props: PageProps<"/events/[eventId]/review">,
) {
  const { eventId } = await props.params;

  if (!isUuid(eventId)) notFound();

  const user = await requirePageUser();
  const data = await getEventPageData(eventId, user.id);

  if (!data) notFound();

  const { event } = data;

  if (event.status === "open") redirect(`/events/${eventId}`);

  const draw = await getMyDraw(event, user.id);

  if (!draw) notFound();

  const { recommendation, review } = draw;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageBreadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: event.title, href: `/events/${eventId}` },
          { label: "Review" },
        ]}
      />

      <Card>
        <CardHeader className="space-y-4">
          <CardTitle className="text-3xl">
            {review ? "Edit your review" : "Write your review"}
          </CardTitle>

          <MediaSummary
            title={recommendation.title}
            type={recommendation.type}
            imageUrl={recommendation.imageUrl}
            releaseYear={recommendation.releaseYear}
            creator={recommendation.creator}
          />
        </CardHeader>

        <CardContent>
          <ReviewForm
            eventId={eventId}
            recommendationId={recommendation.id}
            defaultValues={
              review
                ? { score: review.score, reviewMd: review.reviewMd ?? "" }
                : undefined
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
