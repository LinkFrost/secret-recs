import "server-only";

import { and, count, eq, inArray } from "drizzle-orm";

import { UserError } from "~/server/actionUtils";
import {
  assignments,
  events,
  participantMembers,
  recommendations,
  reviews,
  users,
} from "~/server/db/schema";
import { userFields } from "~/server/db/userFields";
import { getMembership, withEventLock } from "~/server/events/access";
import { MIN_PARTICIPANTS } from "~/utils/eventUtils";
import { buildAssignments } from "./buildAssignments";

const MAX_REDRAW_ATTEMPTS = 50;

type RunDrawInput = {
  eventId: string;
  hostId: string;
  acknowledgedPendingIds: string[];
};

export const runDraw = async ({
  eventId,
  hostId,
  acknowledgedPendingIds,
}: RunDrawInput) =>
  withEventLock(eventId, "update", async (tx, event) => {
    const host = await getMembership(tx, eventId, hostId);

    if (host?.status !== "accepted" || host.role !== "host") {
      throw new UserError("Only the host can draw names.");
    }

    if (event.status === "completed") {
      throw new UserError("This event is already completed.");
    }

    if (event.recommendersRevealedAt) {
      throw new UserError("Names can't be re-drawn after the reveal.");
    }

    const members = await tx
      .select({
        id: participantMembers.id,
        userId: participantMembers.userId,
      })
      .from(participantMembers)
      .where(
        and(
          eq(participantMembers.eventId, eventId),
          eq(participantMembers.status, "accepted"),
        ),
      );

    if (members.length < MIN_PARTICIPANTS) {
      throw new UserError(
        `You need at least ${MIN_PARTICIPANTS} participants to draw names.`,
      );
    }

    const recs = await tx
      .select({ id: recommendations.id, userId: recommendations.userId })
      .from(recommendations)
      .where(eq(recommendations.eventId, eventId));

    const recByUser = new Map(recs.map((rec) => [rec.userId, rec.id]));

    if (
      recs.length !== members.length ||
      members.some(({ userId }) => !recByUser.has(userId))
    ) {
      throw new UserError("Everyone needs to submit a rec before the draw.");
    }

    const pending = await tx
      .select({ id: participantMembers.id })
      .from(participantMembers)
      .where(
        and(
          eq(participantMembers.eventId, eventId),
          eq(participantMembers.status, "invited"),
        ),
      );

    const acknowledged = new Set(acknowledgedPendingIds);

    const pendingChanged =
      pending.length !== acknowledged.size ||
      pending.some(({ id }) => !acknowledged.has(id));

    if (pendingChanged) {
      const pendingUsers = await tx
        .select({ memberId: participantMembers.id, user: userFields })
        .from(participantMembers)
        .innerJoin(users, eq(users.id, participantMembers.userId))
        .where(
          and(
            eq(participantMembers.eventId, eventId),
            eq(participantMembers.status, "invited"),
          ),
        );

      return { status: "needs_confirmation" as const, pending: pendingUsers };
    }

    const previous = new Map<string, string>();

    if (event.status === "drawn") {
      const [{ total = 0 } = {}] = await tx
        .select({ total: count() })
        .from(reviews)
        .innerJoin(assignments, eq(assignments.id, reviews.assignmentId))
        .where(eq(assignments.eventId, eventId));

      if (total > 0) {
        throw new UserError("A review has been posted, so the draw is locked.");
      }

      const old = await tx
        .select({
          assignedUserId: assignments.assignedUserId,
          recommendationId: assignments.recommendationId,
        })
        .from(assignments)
        .where(eq(assignments.eventId, eventId));

      old.forEach((row) =>
        previous.set(row.assignedUserId, row.recommendationId),
      );

      await tx.delete(assignments).where(eq(assignments.eventId, eventId));
    }

    await tx
      .update(participantMembers)
      .set({ status: "expired" })
      .where(
        and(
          eq(participantMembers.eventId, eventId),
          eq(participantMembers.status, "invited"),
        ),
      );

    const entries = members.map(({ userId }) => ({
      userId,
      recommendationId: recByUser.get(userId)!,
    }));

    let rows = buildAssignments(entries);

    // With few people there are only a couple of possible rings, so make
    // sure a re-draw actually changes something.
    for (
      let attempt = 0;
      previous.size > 0 &&
      attempt < MAX_REDRAW_ATTEMPTS &&
      rows.every(
        (row) => previous.get(row.assignedUserId) === row.recommendationId,
      );
      attempt++
    ) {
      rows = buildAssignments(entries);
    }

    await tx
      .insert(assignments)
      .values(rows.map((row) => ({ eventId, ...row })));

    await tx
      .update(events)
      .set({ status: "drawn", drawnAt: new Date() })
      .where(eq(events.id, eventId));

    const recipients = await tx
      .select({ email: users.email })
      .from(users)
      .where(
        inArray(
          users.id,
          members.map(({ userId }) => userId),
        ),
      );

    return {
      status: "drawn" as const,
      eventTitle: event.title,
      recipients,
    };
  });
