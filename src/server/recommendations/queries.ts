import "server-only";

import { and, asc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { db } from "~/server/db";
import { recommendationFields } from "~/server/db/recommendationFields";
import {
  assignments,
  events,
  participantMembers,
  recommendations,
  reviews,
  users,
} from "~/server/db/schema";
import { pickUserFields, userFields } from "~/server/db/userFields";
import {
  canSeeRecommender,
  canSeeReview,
  isRevealed,
} from "~/server/visibility";

const getUser = async (userId: string) => {
  const [user] = await db
    .select(userFields)
    .from(users)
    .where(eq(users.id, userId));

  return user ?? null;
};

export const getMyDraw = async (
  event: { id: string; recommendersRevealedAt: Date | null },
  viewerId: string,
) => {
  const [row] = await db
    .select({
      recommendation: recommendationFields,
      recommenderId: recommendations.userId,
      score: reviews.score,
      reviewMd: reviews.reviewMd,
    })
    .from(assignments)
    .innerJoin(
      recommendations,
      eq(recommendations.id, assignments.recommendationId),
    )
    .leftJoin(reviews, eq(reviews.assignmentId, assignments.id))
    .where(
      and(
        eq(assignments.eventId, event.id),
        eq(assignments.assignedUserId, viewerId),
      ),
    );

  if (!row) return null;

  const hasReview = row.score !== null;

  const showRecommender = canSeeRecommender({
    viewerId,
    event,
    recommenderId: row.recommenderId,
    assigneeId: viewerId,
    hasReview,
  });

  return {
    recommendation: row.recommendation,
    review: hasReview ? { score: row.score!, reviewMd: row.reviewMd } : null,
    recommender: showRecommender ? await getUser(row.recommenderId) : null,
  };
};

export const getRecommendationForViewer = async (
  eventId: string,
  recommendationId: string,
  viewerId: string,
) => {
  const [event] = await db
    .select({
      id: events.id,
      title: events.title,
      status: events.status,
      recommendersRevealedAt: events.recommendersRevealedAt,
    })
    .from(events)
    .where(eq(events.id, eventId));

  if (!event) return null;

  const [membership] = await db
    .select({ status: participantMembers.status })
    .from(participantMembers)
    .where(
      and(
        eq(participantMembers.eventId, eventId),
        eq(participantMembers.userId, viewerId),
      ),
    );

  if (membership?.status !== "accepted") return null;

  const [row] = await db
    .select({
      recommendation: recommendationFields,
      recommenderId: recommendations.userId,
      assigneeId: assignments.assignedUserId,
      score: reviews.score,
      reviewMd: reviews.reviewMd,
      reviewedAt: reviews.updatedAt,
    })
    .from(recommendations)
    .leftJoin(assignments, eq(assignments.recommendationId, recommendations.id))
    .leftJoin(reviews, eq(reviews.assignmentId, assignments.id))
    .where(
      and(
        eq(recommendations.id, recommendationId),
        eq(recommendations.eventId, eventId),
      ),
    );

  if (!row) return null;

  const isRecommender = row.recommenderId === viewerId;
  const isAssignee = row.assigneeId === viewerId;

  if (!isRecommender && !isAssignee && !isRevealed(event)) return null;

  const hasReview = row.score !== null;

  const showRecommender = canSeeRecommender({
    viewerId,
    event,
    recommenderId: row.recommenderId,
    assigneeId: row.assigneeId,
    hasReview,
  });

  const showReview = canSeeReview({
    viewerId,
    event,
    assigneeId: row.assigneeId,
  });

  const showAssignee = (isAssignee || isRevealed(event)) && row.assigneeId;

  const [recommender, assignee] = await Promise.all([
    showRecommender ? getUser(row.recommenderId) : null,
    showAssignee ? getUser(row.assigneeId!) : null,
  ]);

  return {
    event,
    recommendation: row.recommendation,
    role: isRecommender
      ? ("recommender" as const)
      : isAssignee
        ? ("assignee" as const)
        : ("participant" as const),
    recommender,
    assignee,
    review:
      showReview && hasReview
        ? {
            score: row.score!,
            reviewMd: row.reviewMd,
            reviewedAt: row.reviewedAt!,
          }
        : null,
    canReview: isAssignee && event.status !== "open",
  };
};

export const listRevealedRecommendations = async (event: {
  id: string;
  recommendersRevealedAt: Date | null;
}) => {
  if (!isRevealed(event)) return [];

  const recommender = alias(users, "recommender");
  const assignee = alias(users, "assignee");

  return db
    .select({
      recommendation: recommendationFields,
      recommender: pickUserFields(recommender),
      assignee: pickUserFields(assignee),
      score: reviews.score,
    })
    .from(recommendations)
    .innerJoin(recommender, eq(recommender.id, recommendations.userId))
    .innerJoin(
      assignments,
      eq(assignments.recommendationId, recommendations.id),
    )
    .innerJoin(assignee, eq(assignee.id, assignments.assignedUserId))
    .leftJoin(reviews, eq(reviews.assignmentId, assignments.id))
    .where(eq(recommendations.eventId, event.id))
    .orderBy(asc(recommendations.createdAt));
};

export const getMyRecommendation = async (eventId: string, userId: string) => {
  const [recommendation] = await db
    .select({
      type: recommendations.type,
      title: recommendations.title,
      releaseYear: recommendations.releaseYear,
      creator: recommendations.creator,
      imageUrl: recommendations.imageUrl,
      url: recommendations.url,
      descriptionMd: recommendations.descriptionMd,
      recommendationReason: recommendations.recommendationReason,
      externalSource: recommendations.externalSource,
      externalId: recommendations.externalId,
    })
    .from(recommendations)
    .where(
      and(
        eq(recommendations.eventId, eventId),
        eq(recommendations.userId, userId),
      ),
    );

  return recommendation ?? null;
};
