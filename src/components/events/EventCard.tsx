import { CrownIcon } from "lucide-react";
import Link from "next/link";

import { EventStatusBadge } from "~/components/events/EventStatusBadge";
import { StarRating } from "~/components/reviews/StarRating";
import { Badge } from "~/components/ui/badge";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { UserAvatar } from "~/components/users/UserAvatar";
import { type listMyEvents } from "~/server/events/queries";
import { formatShortDate } from "~/utils/dateUtils";

type MyEvent = Awaited<ReturnType<typeof listMyEvents>>[number];

const EventHint = ({ event }: { event: MyEvent }) => {
  if (event.status === "open") {
    if (!event.hasSubmitted) {
      return (
        <p className="font-medium text-festive">
          Submit your rec
          {event.submissionDeadline &&
            ` · due ${formatShortDate(event.submissionDeadline)}`}
        </p>
      );
    }

    return (
      <p className="text-muted-foreground">
        {event.recCount} of {event.memberCount} recs in
      </p>
    );
  }

  if (event.score !== null) {
    return (
      <p className="flex items-center gap-2 text-muted-foreground">
        You rated <StarRating score={event.score} size="sm" />
      </p>
    );
  }

  if (event.hasAssignment) {
    return <p className="font-medium text-festive">Your draw is ready →</p>;
  }

  return <p className="text-muted-foreground">Names drawn</p>;
};

export const EventCard = ({ event }: { event: MyEvent }) => {
  const extraMembers = event.memberCount - event.avatarMembers.length;

  return (
    <Link href={`/events/${event.id}`} className="group block h-full">
      <Card className="h-full transition-shadow group-hover:ring-2 group-hover:ring-ring/40">
        <CardHeader className="space-y-2">
          <CardTitle className="font-display text-xl leading-snug">
            {event.title}
          </CardTitle>

          <div className="flex flex-wrap gap-1.5">
            <EventStatusBadge
              status={event.status}
              revealed={event.recommendersRevealedAt !== null}
            />

            {event.isHost && (
              <Badge variant="outline">
                <CrownIcon />
                Host
              </Badge>
            )}
          </div>
        </CardHeader>

        <CardContent className="text-sm">
          <EventHint event={event} />
        </CardContent>

        <CardFooter className="mt-auto">
          <div className="flex items-center -space-x-2">
            {event.avatarMembers.map((member) => (
              <UserAvatar
                key={member.id}
                user={member}
                className="size-7 ring-2 ring-card"
              />
            ))}

            {extraMembers > 0 && (
              <span className="z-10 flex size-7 items-center justify-center rounded-full bg-muted text-xs text-muted-foreground ring-2 ring-card">
                +{extraMembers}
              </span>
            )}
          </div>
        </CardFooter>
      </Card>
    </Link>
  );
};
