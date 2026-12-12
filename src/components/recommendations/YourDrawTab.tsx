import { HourglassIcon } from "lucide-react";

import { UnwrapGift } from "~/components/festive/UnwrapGift";
import { DrawCard } from "~/components/recommendations/DrawCard";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "~/components/ui/empty";
import { getMyDraw } from "~/server/recommendations/queries";

type YourDrawTabProps = {
  event: {
    id: string;
    status: "open" | "drawn" | "completed";
    recommendersRevealedAt: Date | null;
  };
  viewerId: string;
  missingRecs: number;
};

export const YourDrawTab = async ({
  event,
  viewerId,
  missingRecs,
}: YourDrawTabProps) => {
  const draw =
    event.status === "open" ? null : await getMyDraw(event, viewerId);

  if (!draw) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <HourglassIcon />
          </EmptyMedia>

          <EmptyTitle>
            {event.status === "open"
              ? "Names haven't been drawn yet"
              : "No assignment found"}
          </EmptyTitle>

          <EmptyDescription>
            {event.status === "open"
              ? missingRecs > 0
                ? `Waiting on ${missingRecs} more ${missingRecs === 1 ? "rec" : "recs"}.`
                : "Everyone's rec is in. Waiting on the host to draw names."
              : "You weren't part of the draw for this event."}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <UnwrapGift
      storageKey={`unwrapped:${draw.recommendation.id}`}
      defaultOpen={draw.review !== null}
    >
      <DrawCard eventId={event.id} draw={draw} />
    </UnwrapGift>
  );
};
