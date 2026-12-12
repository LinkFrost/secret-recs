import "server-only";

import { and, asc, count, desc, eq, inArray } from "drizzle-orm";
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
import { pickUserFields, userFields } from "~/server/db/userFields";
import { listEventMembers } from "~/server/members/queries";

const MEMBER_AVATARS = 5;

export const listMyEvents = async (userId: string) => {
  const hostUser = alias(users, "host_user");

  const rows = await db
    .select({
      id: events.id,
      title: events.title,
      status: events.status,
      recommendersRevealedAt: events.recommendersRevealedAt,
      submissionDeadline: events.submissionDeadline,
      role: participantMembers.role,
      host: pickUserFields(hostUser),
    })
    .from(participantMembers)
    .innerJoin(events, eq(events.id, participantMembers.eventId))
    .innerJoin(hostUser, eq(hostUser.id, events.createdById))
    .where(
      and(
        eq(participantMembers.userId, userId),
        eq(participantMembers.status, "accepted"),
      ),
    )
    .orderBy(desc(events.updatedAt));

  if (rows.length === 0) return [];

  const eventIds = rows.map(({ id }) => id);

  const [members, recCounts, myRecs, myAssignments] = await Promise.all([
    db
      .select({ eventId: participantMembers.eventId, user: userFields })
      .from(participantMembers)
      .innerJoin(users, eq(users.id, participantMembers.userId))
      .where(
        and(
          inArray(participantMembers.eventId, eventIds),
          eq(participantMembers.status, "accepted"),
        ),
      )
      .orderBy(asc(participantMembers.createdAt)),
    db
      .select({ eventId: recommendations.eventId, total: count() })
      .from(recommendations)
      .where(inArray(recommendations.eventId, eventIds))
      .groupBy(recommendations.eventId),
    db
      .select({ eventId: recommendations.eventId })
      .from(recommendations)
      .where(
        and(
          inArray(recommendations.eventId, eventIds),
          eq(recommendations.userId, userId),
        ),
      ),
    db
      .select({ eventId: assignments.eventId, score: reviews.score })
      .from(assignments)
      .leftJoin(reviews, eq(reviews.assignmentId, assignments.id))
      .where(
        and(
          inArray(assignments.eventId, eventIds),
          eq(assignments.assignedUserId, userId),
        ),
      ),
  ]);

  const cards = rows.map((row) => {
    const eventMembers = members
      .filter(({ eventId }) => eventId === row.id)
      .map(({ user }) => user);

    const assignment = myAssignments.find(({ eventId }) => eventId === row.id);
    const hasSubmitted = myRecs.some(({ eventId }) => eventId === row.id);
    const score = assignment?.score ?? null;

    const needsAction =
      row.status === "open"
        ? !hasSubmitted
        : assignment !== undefined && score === null;

    return {
      ...row,
      isHost: row.role === "host",
      memberCount: eventMembers.length,
      avatarMembers: eventMembers.slice(0, MEMBER_AVATARS),
      recCount: recCounts.find(({ eventId }) => eventId === row.id)?.total ?? 0,
      hasSubmitted,
      hasAssignment: assignment !== undefined,
      score,
      needsAction,
    };
  });

  return [
    ...cards.filter(({ needsAction }) => needsAction),
    ...cards.filter(({ needsAction }) => !needsAction),
  ];
};

export const listPendingInvites = async (userId: string) => {
  const inviter = alias(users, "inviter");

  return db
    .select({
      eventId: events.id,
      eventTitle: events.title,
      inviter: pickUserFields(inviter),
    })
    .from(participantMembers)
    .innerJoin(events, eq(events.id, participantMembers.eventId))
    .leftJoin(inviter, eq(inviter.id, participantMembers.invitedById))
    .where(
      and(
        eq(participantMembers.userId, userId),
        eq(participantMembers.status, "invited"),
        eq(events.status, "open"),
      ),
    )
    .orderBy(desc(participantMembers.createdAt));
};

export const getEventByInviteCode = async (inviteCode: string) => {
  const [row] = await db
    .select({
      id: events.id,
      title: events.title,
      descriptionMd: events.descriptionMd,
      status: events.status,
      host: userFields,
    })
    .from(events)
    .innerJoin(users, eq(users.id, events.createdById))
    .where(eq(events.inviteCode, inviteCode));

  if (!row) return null;

  const [{ total = 0 } = {}] = await db
    .select({ total: count() })
    .from(participantMembers)
    .where(
      and(
        eq(participantMembers.eventId, row.id),
        eq(participantMembers.status, "accepted"),
      ),
    );

  return { ...row, memberCount: total };
};

export const getEventPageData = cache(
  async (eventId: string, viewerId: string) => {
    const [event] = await db
      .select({
        id: events.id,
        title: events.title,
        descriptionMd: events.descriptionMd,
        status: events.status,
        submissionDeadline: events.submissionDeadline,
        reviewDeadline: events.reviewDeadline,
        drawnAt: events.drawnAt,
        recommendersRevealedAt: events.recommendersRevealedAt,
        completedAt: events.completedAt,
        host: userFields,
      })
      .from(events)
      .innerJoin(users, eq(users.id, events.createdById))
      .where(eq(events.id, eventId));

    if (!event) return null;

    const [membership] = await db
      .select({
        role: participantMembers.role,
        status: participantMembers.status,
      })
      .from(participantMembers)
      .where(
        and(
          eq(participantMembers.eventId, eventId),
          eq(participantMembers.userId, viewerId),
        ),
      );

    if (membership?.status !== "accepted") return null;

    const [members, myRecommendation, reviewTotals] = await Promise.all([
      listEventMembers(eventId),
      db
        .select()
        .from(recommendations)
        .where(
          and(
            eq(recommendations.eventId, eventId),
            eq(recommendations.userId, viewerId),
          ),
        ),
      db
        .select({ total: count() })
        .from(reviews)
        .innerJoin(assignments, eq(assignments.id, reviews.assignmentId))
        .where(eq(assignments.eventId, eventId)),
    ]);

    const accepted = members.filter(({ status }) => status === "accepted");

    return {
      event,
      isHost: membership.role === "host",
      members,
      myRecommendation: myRecommendation[0] ?? null,
      progress: {
        accepted: accepted.length,
        submitted: accepted.filter(({ hasSubmitted }) => hasSubmitted).length,
        reviewed: reviewTotals[0]?.total ?? 0,
      },
    };
  },
);

export const getManageData = async (eventId: string, viewerId: string) => {
  const [event] = await db
    .select({
      id: events.id,
      title: events.title,
      descriptionMd: events.descriptionMd,
      status: events.status,
      inviteCode: events.inviteCode,
      submissionDeadline: events.submissionDeadline,
      reviewDeadline: events.reviewDeadline,
      recommendersRevealedAt: events.recommendersRevealedAt,
    })
    .from(events)
    .where(eq(events.id, eventId));

  if (!event) return null;

  const [membership] = await db
    .select({
      role: participantMembers.role,
      status: participantMembers.status,
    })
    .from(participantMembers)
    .where(
      and(
        eq(participantMembers.eventId, eventId),
        eq(participantMembers.userId, viewerId),
      ),
    );

  if (membership?.status !== "accepted" || membership.role !== "host") {
    return null;
  }

  const [members, reviewTotals] = await Promise.all([
    listEventMembers(eventId, { includeInactive: true }),
    db
      .select({ total: count() })
      .from(reviews)
      .innerJoin(assignments, eq(assignments.id, reviews.assignmentId))
      .where(eq(assignments.eventId, eventId)),
  ]);

  return { event, members, reviewCount: reviewTotals[0]?.total ?? 0 };
};
