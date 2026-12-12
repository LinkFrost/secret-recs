import { CalendarClockIcon, CheckIcon, CrownIcon } from "lucide-react";
import Link from "next/link";

import { LeaveEventButton } from "~/components/events/LeaveEventButton";
import { PhaseStepper } from "~/components/events/PhaseStepper";
import { MarkdownContent } from "~/components/markdown/MarkdownContent";
import { MediaSummary } from "~/components/recommendations/MediaSummary";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Item, ItemActions, ItemContent } from "~/components/ui/item";
import { Progress } from "~/components/ui/progress";
import { UserChip } from "~/components/users/UserChip";
import { type getEventPageData } from "~/server/events/queries";
import { formatDate } from "~/utils/dateUtils";

type EventPageData = NonNullable<Awaited<ReturnType<typeof getEventPageData>>>;

const percent = (value: number, total: number) =>
  total === 0 ? 0 : Math.round((value / total) * 100);

export const EventOverview = ({ data }: { data: EventPageData }) => {
  const { event, members, myRecommendation, progress, isHost } = data;

  const isOpen = event.status === "open";

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle>About this event</CardTitle>
          </CardHeader>

          <CardContent>
            {event.descriptionMd ? (
              <MarkdownContent>{event.descriptionMd}</MarkdownContent>
            ) : (
              <p className="text-sm text-muted-foreground">No description.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Your recommendation</CardTitle>

            {isOpen && (
              <CardDescription>
                Everyone submits one rec. Names are drawn once all of them are
                in.
              </CardDescription>
            )}
          </CardHeader>

          <CardContent className="space-y-4">
            {myRecommendation ? (
              <MediaSummary
                title={myRecommendation.title}
                type={myRecommendation.type}
                imageUrl={myRecommendation.imageUrl}
                releaseYear={myRecommendation.releaseYear}
                creator={myRecommendation.creator}
              />
            ) : (
              <p className="text-sm text-muted-foreground">
                {isOpen
                  ? "You haven't submitted a rec yet."
                  : "You didn't submit a rec."}
              </p>
            )}

            {isOpen && (
              <Button asChild>
                <Link href={`/events/${event.id}/recommend`}>
                  {myRecommendation ? "Edit your rec" : "Submit your rec"}
                </Link>
              </Button>
            )}

            {!isOpen && myRecommendation && (
              <p className="text-sm text-muted-foreground">Locked</p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Status</CardTitle>
          </CardHeader>

          <CardContent className="space-y-4">
            <PhaseStepper status={event.status} />

            {(event.submissionDeadline ?? event.reviewDeadline) && (
              <ul className="space-y-1 text-sm text-muted-foreground">
                {event.submissionDeadline && (
                  <li className="flex items-center gap-2">
                    <CalendarClockIcon className="size-4" />
                    Recs due {formatDate(event.submissionDeadline)}
                  </li>
                )}

                {event.reviewDeadline && (
                  <li className="flex items-center gap-2">
                    <CalendarClockIcon className="size-4" />
                    Reviews due {formatDate(event.reviewDeadline)}
                  </li>
                )}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Progress</CardTitle>
          </CardHeader>

          <CardContent className="space-y-2">
            <p className="text-sm">
              {isOpen
                ? `Recs submitted ${progress.submitted}/${progress.accepted}`
                : `Reviews in ${progress.reviewed}/${progress.accepted}`}
            </p>

            <Progress
              value={percent(
                isOpen ? progress.submitted : progress.reviewed,
                progress.accepted,
              )}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Participants</CardTitle>
          </CardHeader>

          <CardContent className="space-y-1">
            {members.map((member) => {
              const isDone = isOpen ? member.hasSubmitted : member.hasReviewed;

              return (
                <Item key={member.memberId} size="sm" className="px-0 py-1.5">
                  <ItemContent>
                    <UserChip user={member.user} />
                  </ItemContent>

                  <ItemActions>
                    {member.role === "host" && (
                      <Badge variant="outline">
                        <CrownIcon />
                        Host
                      </Badge>
                    )}

                    {member.status === "invited" && (
                      <Badge variant="outline">Invited</Badge>
                    )}

                    {member.status === "accepted" && isDone && (
                      <>
                        <CheckIcon className="size-4 text-primary" />

                        <span className="sr-only">
                          {isOpen ? "Submitted a rec" : "Posted a review"}
                        </span>
                      </>
                    )}
                  </ItemActions>
                </Item>
              );
            })}
          </CardContent>
        </Card>

        {!isHost && isOpen && <LeaveEventButton eventId={event.id} />}
      </div>
    </div>
  );
};
