"use client";

import { CheckIcon, XIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { ConfirmDialog } from "~/components/events/manage/ConfirmDialog";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "~/components/ui/item";
import { drawNames } from "~/server/draw/actions";
import { completeEvent, revealAllRecommenders } from "~/server/events/actions";
import { MIN_PARTICIPANTS, type EventStatus } from "~/utils/eventUtils";
import { getDisplayName, type PublicUser } from "~/utils/userUtils";

type PhaseControlsProps = {
  event: {
    id: string;
    status: EventStatus;
    recommendersRevealedAt: Date | null;
  };
  members: {
    memberId: string;
    status: "invited" | "accepted" | "declined" | "expired";
    hasSubmitted: boolean;
    user: PublicUser;
  }[];
  reviewCount: number;
};

const ChecklistRow = ({
  passed,
  children,
}: {
  passed: boolean;
  children: React.ReactNode;
}) => (
  <li className="flex items-center gap-2">
    {passed ? (
      <CheckIcon className="size-4 text-primary" />
    ) : (
      <XIcon className="size-4 text-destructive" />
    )}

    {children}
  </li>
);

export const PhaseControls = ({
  event,
  members,
  reviewCount,
}: PhaseControlsProps) => {
  const router = useRouter();

  const accepted = members.filter(({ status }) => status === "accepted");
  const pending = members.filter(({ status }) => status === "invited");
  const missingRecs = accepted.filter(({ hasSubmitted }) => !hasSubmitted);

  const hasEnoughPeople = accepted.length >= MIN_PARTICIPANTS;
  const canDraw = hasEnoughPeople && missingRecs.length === 0;

  const isOpen = event.status === "open";
  const isRevealed = event.recommendersRevealedAt !== null;
  const canRedraw =
    event.status === "drawn" && reviewCount === 0 && !isRevealed;

  const handleDraw = async () => {
    const result = await drawNames({
      eventId: event.id,
      acknowledgedPendingIds: pending.map(({ memberId }) => memberId),
    });

    if (!result.ok) {
      toast.error(result.error);

      return;
    }

    if (result.data.status === "needs_confirmation") {
      toast.info("The invite list changed. Review it and confirm again.");
      router.refresh();

      return;
    }

    toast.success(isOpen ? "Names drawn!" : "Names re-drawn.");
    router.refresh();
  };

  const handleReveal = async () => {
    const result = await revealAllRecommenders(event.id);

    if (!result.ok) {
      toast.error(result.error);

      return;
    }

    toast.success("Everyone can see the recommenders now.");
    router.refresh();
  };

  const handleComplete = async () => {
    const result = await completeEvent(event.id);

    if (!result.ok) {
      toast.error(result.error);

      return;
    }

    toast.success("Event completed.");
    router.refresh();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Phase</CardTitle>
      </CardHeader>

      <CardContent>
        <ItemGroup className="gap-4">
          {isOpen && (
            <Item variant="outline">
              <ItemContent>
                <ItemTitle>Draw names</ItemTitle>

                <ItemDescription>
                  Everyone gets one rec to check out. Recs and members lock once
                  names are drawn.
                </ItemDescription>

                <ul className="space-y-1 pt-2 text-sm">
                  <ChecklistRow passed={hasEnoughPeople}>
                    {accepted.length} participants (min {MIN_PARTICIPANTS})
                  </ChecklistRow>

                  <ChecklistRow passed={missingRecs.length === 0}>
                    {missingRecs.length === 0
                      ? "Everyone has submitted a rec"
                      : `Waiting on ${missingRecs
                          .map(({ user }) => getDisplayName(user))
                          .join(", ")}`}
                  </ChecklistRow>
                </ul>
              </ItemContent>

              <ItemActions>
                <ConfirmDialog
                  trigger={<Button disabled={!canDraw}>Draw names</Button>}
                  title="Draw names?"
                  description="Each person is secretly assigned someone else's rec. Membership and recs are locked afterward."
                  confirmLabel="Draw names"
                  onConfirm={handleDraw}
                >
                  {pending.length > 0 && (
                    <div className="space-y-2 rounded-md border p-3 text-sm">
                      <p>
                        These people haven&apos;t responded and will be left
                        out:
                      </p>

                      <ul className="list-disc pl-5">
                        {pending.map(({ memberId, user }) => (
                          <li key={memberId}>{getDisplayName(user)}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </ConfirmDialog>
              </ItemActions>
            </Item>
          )}

          {event.status === "drawn" && (
            <Item variant="outline">
              <ItemContent>
                <ItemTitle>Re-draw</ItemTitle>

                <ItemDescription>
                  {reviewCount > 0
                    ? "A review has been posted, so the draw is locked."
                    : isRevealed
                      ? "Names can't be re-drawn after the reveal."
                      : "Shuffle everyone's assignment again."}
                </ItemDescription>
              </ItemContent>

              <ItemActions>
                <ConfirmDialog
                  trigger={
                    <Button variant="outline" disabled={!canRedraw}>
                      Re-draw
                    </Button>
                  }
                  title="Re-draw names?"
                  description="Everyone gets a new assignment."
                  confirmLabel="Re-draw"
                  onConfirm={handleDraw}
                />
              </ItemActions>
            </Item>
          )}

          {!isOpen && !isRevealed && (
            <Item variant="outline">
              <ItemContent>
                <ItemTitle>Reveal all recommenders</ItemTitle>

                <ItemDescription>
                  {reviewCount} of {accepted.length} reviewed so far. Revealing
                  shows everyone who recommended what, and all reviews.
                </ItemDescription>
              </ItemContent>

              <ItemActions>
                <ConfirmDialog
                  trigger={
                    <Button className="bg-gold text-gold-foreground hover:bg-gold/90">
                      Reveal all
                    </Button>
                  }
                  title="Reveal all recommenders?"
                  description="Everyone will see who recommended what, and all reviews. This can't be undone."
                  confirmLabel="Reveal"
                  onConfirm={handleReveal}
                />
              </ItemActions>
            </Item>
          )}

          {event.status === "drawn" && (
            <Item variant="outline">
              <ItemContent>
                <ItemTitle>Complete event</ItemTitle>

                <ItemDescription>
                  Marks the event as finished. Reviews can still be posted
                  afterward.
                </ItemDescription>
              </ItemContent>

              <ItemActions>
                <ConfirmDialog
                  trigger={<Button variant="outline">Complete</Button>}
                  title="Complete this event?"
                  description="Reviews can still be posted after completion."
                  confirmLabel="Complete"
                  onConfirm={handleComplete}
                />
              </ItemActions>
            </Item>
          )}

          {event.status === "completed" && isRevealed && (
            <p className="text-sm text-muted-foreground">
              This event is complete and revealed. Nothing left to do.
            </p>
          )}
        </ItemGroup>
      </CardContent>
    </Card>
  );
};
