import "server-only";

type EventReveal = { recommendersRevealedAt: Date | null };

export const isRevealed = (event: EventReveal) =>
  event.recommendersRevealedAt !== null;

export const canSeeRecommender = ({
  viewerId,
  event,
  recommenderId,
  assigneeId,
  hasReview,
}: {
  viewerId: string;
  event: EventReveal;
  recommenderId: string;
  assigneeId: string | null;
  hasReview: boolean;
}) => {
  if (recommenderId === viewerId) return true;

  if (isRevealed(event)) return true;

  return assigneeId === viewerId && hasReview;
};

export const canSeeReview = ({
  viewerId,
  event,
  assigneeId,
}: {
  viewerId: string;
  event: EventReveal;
  assigneeId: string | null;
}) => assigneeId === viewerId || isRevealed(event);
