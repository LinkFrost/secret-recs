import { CrownIcon } from "lucide-react";
import Link from "next/link";

import { EventStatusBadge } from "~/components/events/EventStatusBadge";
import { GiftTag } from "~/components/events/GiftTag";
import { StarRating } from "~/components/reviews/StarRating";
import { Badge } from "~/components/ui/badge";
import { UserAvatar } from "~/components/users/UserAvatar";
import { type listMyEvents } from "~/server/events/queries";
import { formatShortDate } from "~/utils/dateUtils";
import { getDisplayName } from "~/utils/userUtils";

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
    <Link
      href={`/events/${event.id}`}
      className="group mt-6 block h-full rounded-xl focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <GiftTag className="h-full">
        <div className="flex flex-1 flex-col gap-3">
          <p className="font-tag text-lg leading-none text-muted-foreground">
            From: {event.isHost ? "you" : getDisplayName(event.host)}
          </p>

          <h3 className="font-display text-xl leading-snug font-semibold">
            {event.title}
          </h3>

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

          <div className="text-sm">
            <EventHint event={event} />
          </div>

          <div className="mt-auto flex items-center -space-x-2 pt-1">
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
        </div>
      </GiftTag>
    </Link>
  );
};
