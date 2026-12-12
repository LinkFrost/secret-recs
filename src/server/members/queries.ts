import "server-only";

import { and, asc, eq, inArray } from "drizzle-orm";

import { db } from "~/server/db";
import {
  assignments,
  participantMembers,
  recommendations,
  reviews,
  users,
} from "~/server/db/schema";
import { userFields } from "~/server/db/userFields";

export const listEventMembers = async (
  eventId: string,
  { includeInactive = false }: { includeInactive?: boolean } = {},
) => {
  const statuses = includeInactive
    ? (["accepted", "invited", "declined", "expired"] as const)
    : (["accepted", "invited"] as const);

  const [members, submitters, reviewers] = await Promise.all([
    db
      .select({
        memberId: participantMembers.id,
        role: participantMembers.role,
        status: participantMembers.status,
        user: userFields,
      })
      .from(participantMembers)
      .innerJoin(users, eq(users.id, participantMembers.userId))
      .where(
        and(
          eq(participantMembers.eventId, eventId),
          inArray(participantMembers.status, [...statuses]),
        ),
      )
      .orderBy(asc(participantMembers.role), asc(participantMembers.createdAt)),
    db
      .select({ userId: recommendations.userId })
      .from(recommendations)
      .where(eq(recommendations.eventId, eventId)),
    db
      .select({ userId: assignments.assignedUserId })
      .from(assignments)
      .innerJoin(reviews, eq(reviews.assignmentId, assignments.id))
      .where(eq(assignments.eventId, eventId)),
  ]);

  const submittedIds = new Set(submitters.map(({ userId }) => userId));
  const reviewedIds = new Set(reviewers.map(({ userId }) => userId));

  return members.map((member) => ({
    ...member,
    hasSubmitted: submittedIds.has(member.user.id),
    hasReviewed: reviewedIds.has(member.user.id),
  }));
};
