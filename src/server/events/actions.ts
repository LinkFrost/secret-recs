"use server";

import { eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { parseInput, runAction, UserError } from "~/server/actionUtils";
import { requireUser } from "~/server/auth/currentUser";
import { db } from "~/server/db";
import {
  assignments,
  events,
  participantMembers,
  reviews,
} from "~/server/db/schema";
import {
  deleteEventSchema,
  eventIdSchema,
  eventSchema,
  type EventValues,
} from "~/utils/eventUtils";
import { requireHost, requireStatus, withEventLock } from "./access";
import { generateInviteCode } from "./inviteCode";

export const createEvent = async (input: EventValues) =>
  runAction(async () => {
    const values = parseInput(eventSchema, input);
    const user = await requireUser();

    const created = await db.transaction(async (tx) => {
      const [event] = await tx
        .insert(events)
        .values({
          title: values.title,
          descriptionMd: values.descriptionMd || null,
          inviteCode: generateInviteCode(),
          createdById: user.id,
          submissionDeadline: values.submissionDeadline,
          reviewDeadline: values.reviewDeadline,
        })
        .returning({ id: events.id });

      if (!event) throw new Error("Event was not created.");

      await tx.insert(participantMembers).values({
        eventId: event.id,
        userId: user.id,
        role: "host",
        status: "accepted",
        respondedAt: new Date(),
      });

      return event;
    });

    revalidatePath("/");

    return { eventId: created.id };
  });

export const updateEvent = async (eventId: string, input: EventValues) =>
  runAction(async () => {
    const values = parseInput(eventSchema, input);
    const user = await requireUser();

    const { event } = await requireHost(db, eventId, user.id);

    requireStatus(
      event,
      ["open", "drawn"],
      "Completed events can't be edited.",
    );

    await db
      .update(events)
      .set({
        title: values.title,
        descriptionMd: values.descriptionMd || null,
        submissionDeadline: values.submissionDeadline,
        reviewDeadline: values.reviewDeadline,
      })
      .where(eq(events.id, eventId));

    revalidatePath("/");
    revalidatePath(`/events/${eventId}`);
  });

export const regenerateInviteCode = async (eventId: string) =>
  runAction(async () => {
    const { eventId: id } = parseInput(eventIdSchema, { eventId });
    const user = await requireUser();

    return withEventLock(id, "share", async (tx, event) => {
      await requireHost(tx, id, user.id);

      requireStatus(
        event,
        ["open"],
        "Invite links can only be changed while the event is open.",
      );

      const inviteCode = generateInviteCode();

      await tx.update(events).set({ inviteCode }).where(eq(events.id, id));

      revalidatePath(`/events/${id}/manage`);

      return { inviteCode };
    });
  });

export const revealAllRecommenders = async (eventId: string) =>
  runAction(async () => {
    const { eventId: id } = parseInput(eventIdSchema, { eventId });
    const user = await requireUser();

    const { event } = await requireHost(db, id, user.id);

    requireStatus(
      event,
      ["drawn", "completed"],
      "Names haven't been drawn yet.",
    );

    if (event.recommendersRevealedAt) {
      throw new UserError("Recommenders are already revealed.");
    }

    await db
      .update(events)
      .set({ recommendersRevealedAt: new Date() })
      .where(eq(events.id, id));

    revalidatePath("/");
    revalidatePath(`/events/${id}`, "layout");
  });

export const completeEvent = async (eventId: string) =>
  runAction(async () => {
    const { eventId: id } = parseInput(eventIdSchema, { eventId });
    const user = await requireUser();

    const { event } = await requireHost(db, id, user.id);

    requireStatus(event, ["drawn"], "Only drawn events can be completed.");

    await db
      .update(events)
      .set({ status: "completed", completedAt: new Date() })
      .where(eq(events.id, id));

    revalidatePath("/");
    revalidatePath(`/events/${id}`, "layout");
  });

export const deleteEvent = async (input: {
  eventId: string;
  confirmTitle: string;
}) =>
  runAction(async () => {
    const { eventId, confirmTitle } = parseInput(deleteEventSchema, input);
    const user = await requireUser();

    const { event } = await requireHost(db, eventId, user.id);

    if (confirmTitle.trim() !== event.title) {
      throw new UserError("Type the event title exactly to confirm.");
    }

    // Reviews restrict assignment deletion, so they have to go first.
    await db.transaction(async (tx) => {
      const eventAssignments = tx
        .select({ id: assignments.id })
        .from(assignments)
        .where(eq(assignments.eventId, eventId));

      await tx
        .delete(reviews)
        .where(inArray(reviews.assignmentId, eventAssignments));

      await tx.delete(events).where(eq(events.id, eventId));
    });

    revalidatePath("/");
  });
