import "server-only";

import {
  and,
  count,
  desc,
  eq,
  exists,
  isNotNull,
  sql,
  type SQL,
} from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { cache } from "react";

import { db } from "~/server/db";
import {
  assignments,
  events,
  participantMembers,
  recommendations,
  reviews,
  users,
} from "~/server/db/schema";
import { userFields } from "~/server/db/userFields";

export const getUserByUsername = cache(async (username: string) => {
  const [user] = await db
    .select({ ...userFields, bio: users.bio })
    .from(users)
    .where(eq(users.username, username));

  return user ?? null;
});

// Other people's profiles only show items from revealed events that the
// viewer was also an accepted participant of.
const sharedAndRevealed = (viewerId: string): SQL =>
  and(
    isNotNull(events.recommendersRevealedAt),
    exists(
      db
        .select({ one: sql`1` })
        .from(participantMembers)
        .where(
          and(
            eq(participantMembers.eventId, events.id),
            eq(participantMembers.userId, viewerId),
            eq(participantMembers.status, "accepted"),
          ),
        ),
    ),
  )!;

export const getProfileLists = async (profileId: string, viewerId: string) => {
  const isOwner = profileId === viewerId;
  const visibility = isOwner ? undefined : sharedAndRevealed(viewerId);

  const mine = alias(participantMembers, "mine");
  const theirs = alias(participantMembers, "theirs");

  const [recommended, reviewed, shared] = await Promise.all([
    db
      .select({
        recommendationId: recommendations.id,
        eventId: events.id,
        eventTitle: events.title,
        title: recommendations.title,
        type: recommendations.type,
        imageUrl: recommendations.imageUrl,
        releaseYear: recommendations.releaseYear,
      })
      .from(recommendations)
      .innerJoin(events, eq(events.id, recommendations.eventId))
      .where(and(eq(recommendations.userId, profileId), visibility))
      .orderBy(desc(recommendations.createdAt)),
    db
      .select({
        recommendationId: recommendations.id,
        eventId: events.id,
        eventTitle: events.title,
        title: recommendations.title,
        type: recommendations.type,
        imageUrl: recommendations.imageUrl,
        releaseYear: recommendations.releaseYear,
        score: reviews.score,
      })
      .from(assignments)
      .innerJoin(reviews, eq(reviews.assignmentId, assignments.id))
      .innerJoin(
        recommendations,
        eq(recommendations.id, assignments.recommendationId),
      )
      .innerJoin(events, eq(events.id, assignments.eventId))
      .where(and(eq(assignments.assignedUserId, profileId), visibility))
      .orderBy(desc(reviews.updatedAt)),
    isOwner
      ? Promise.resolve([{ total: 0 }])
      : db
          .select({ total: count() })
          .from(events)
          .innerJoin(
            mine,
            and(
              eq(mine.eventId, events.id),
              eq(mine.userId, viewerId),
              eq(mine.status, "accepted"),
            ),
          )
          .innerJoin(
            theirs,
            and(
              eq(theirs.eventId, events.id),
              eq(theirs.userId, profileId),
              eq(theirs.status, "accepted"),
            ),
          )
          .where(isNotNull(events.recommendersRevealedAt)),
  ]);

  return {
    isOwner,
    recommended,
    reviewed,
    sharedEventCount: shared[0]?.total ?? 0,
  };
};
