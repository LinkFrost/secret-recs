import { type Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { PageBreadcrumb } from "~/components/layout/PageBreadcrumb";
import { RecommendationForm } from "~/components/recommendations/RecommendationForm";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { requirePageUser } from "~/server/auth/currentUser";
import { db } from "~/server/db";
import { getEvent, getMembership } from "~/server/events/access";
import { getMyRecommendation } from "~/server/recommendations/queries";
import { isUuid } from "~/utils/routeUtils";

export const metadata: Metadata = { title: "Your recommendation" };

export default async function RecommendPage(
  props: PageProps<"/events/[eventId]/recommend">,
) {
  const { eventId } = await props.params;

  if (!isUuid(eventId)) notFound();

  const user = await requirePageUser();

  const [event, membership, existing] = await Promise.all([
    getEvent(db, eventId),
    getMembership(db, eventId, user.id),
    getMyRecommendation(eventId, user.id),
  ]);

  if (!event || membership?.status !== "accepted") notFound();

  if (event.status !== "open") redirect(`/events/${eventId}`);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageBreadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: event.title, href: `/events/${eventId}` },
          { label: "Your rec" },
        ]}
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-3xl">
            {existing ? "Edit your rec" : "Submit your rec"}
          </CardTitle>
        </CardHeader>

        <CardContent>
          <RecommendationForm
            eventId={eventId}
            defaultValues={
              existing
                ? {
                    type: existing.type,
                    title: existing.title,
                    releaseYear: existing.releaseYear?.toString() ?? "",
                    creator: existing.creator ?? "",
                    imageUrl: existing.imageUrl ?? "",
                    url: existing.url ?? "",
                    descriptionMd: existing.descriptionMd ?? "",
                    recommendationReason: existing.recommendationReason ?? "",
                    externalSource: existing.externalSource,
                    externalId: existing.externalId,
                  }
                : undefined
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
