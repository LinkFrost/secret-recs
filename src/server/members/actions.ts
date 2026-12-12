"use server";

import {
  and,
  eq,
  ilike,
  inArray,
  isNull,
  notInArray,
  or,
  sql,
} from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { after } from "next/server";

import { parseInput, runAction, UserError } from "~/server/actionUtils";
import { requireUser } from "~/server/auth/currentUser";
import { db } from "~/server/db";
import {
  events,
  participantMembers,
  recommendations,
  users,
} from "~/server/db/schema";
import { userFields } from "~/server/db/userFields";
import { sendEmail } from "~/server/email/sendEmail";
import { inviteEmail } from "~/server/email/templates";
import {
  getMembership,
  requireHost,
  requireStatus,
  withEventLock,
} from "~/server/events/access";
import {
  eventIdSchema,
  inviteCodeSchema,
  inviteUserSchema,
  memberActionSchema,
  respondToInviteSchema,
  searchUsersSchema,
} from "~/utils/eventUtils";
import { getDisplayName } from "~/utils/userUtils";

const escapeLike = (value: string) => value.replace(/[\\%_]/g, "\\$&");

const refreshEvent = (eventId: string) => {
  revalidatePath("/");
  revalidatePath(`/events/${eventId}`, "layout");
};

export const searchUsers = async (input: { eventId: string; query: string }) =>
  runAction(async () => {
    const { eventId, query } = parseInput(searchUsersSchema, input);
    const user = await requireUser();

    await requireHost(db, eventId, user.id);

    const pattern = `%${escapeLike(query.toLowerCase())}%`;

    const alreadyIn = db
      .select({ userId: participantMembers.userId })
      .from(participantMembers)
      .where(
        and(
          eq(participantMembers.eventId, eventId),
          inArray(participantMembers.status, ["invited", "accepted"]),
        ),
      );

    return db
      .select(userFields)
      .from(users)
      .where(
        and(
          isNull(users.deletedAt),
          notInArray(users.id, alreadyIn),
          or(
            ilike(users.username, pattern),
            sql`lower(coalesce(${users.firstName}, '') || ' ' || coalesce(${users.lastName}, '')) like ${pattern}`,
            sql`lower(${users.email}) = ${query.toLowerCase()}`,
          ),
        ),
      )
      .limit(8);
  });

export const inviteUser = async (input: { eventId: string; userId: string }) =>
  runAction(async () => {
    const { eventId, userId } = parseInput(inviteUserSchema, input);
    const host = await requireUser();

    const invitee = await withEventLock(eventId, "share", async (tx, event) => {
      await requireHost(tx, eventId, host.id);

      requireStatus(
        event,
        ["open"],
        "Invites are closed once names are drawn.",
      );

      const [target] = await tx
        .select({
          id: users.id,
          email: users.email,
          deletedAt: users.deletedAt,
        })
        .from(users)
        .where(eq(users.id, userId));

      if (!target || target.deletedAt) throw new UserError("User not found.");

      const existing = await getMembership(tx, eventId, userId);

      if (existing?.status === "accepted" || existing?.status === "invited") {
        throw new UserError("That person is already part of this event.");
      }

      if (existing) {
        await tx
          .update(participantMembers)
          .set({ status: "invited", invitedById: host.id, respondedAt: null })
          .where(eq(participantMembers.id, existing.id));
      } else {
        await tx.insert(participantMembers).values({
          eventId,
          userId,
          status: "invited",
          invitedById: host.id,
        });
      }

      return { email: target.email, eventTitle: event.title };
    });

    const message = inviteEmail({
      eventTitle: invitee.eventTitle,
      inviterName: getDisplayName(host),
    });

    after(() => sendEmail({ to: invitee.email, ...message }));

    refreshEvent(eventId);
  });

export const removeMember = async (input: {
  eventId: string;
  memberId: string;
}) =>
  runAction(async () => {
    const { eventId, memberId } = parseInput(memberActionSchema, input);
    const host = await requireUser();

    await withEventLock(eventId, "share", async (tx, event) => {
      await requireHost(tx, eventId, host.id);

      requireStatus(
        event,
        ["open"],
        "Members are locked once names are drawn.",
      );

      const [member] = await tx
        .select()
        .from(participantMembers)
        .where(
          and(
            eq(participantMembers.id, memberId),
            eq(participantMembers.eventId, eventId),
          ),
        );

      if (!member) throw new UserError("Member not found.");

      if (member.role === "host") {
        throw new UserError("The host can't be removed.");
      }

      await tx
        .delete(recommendations)
        .where(
          and(
            eq(recommendations.eventId, eventId),
            eq(recommendations.userId, member.userId),
          ),
        );

      await tx
        .delete(participantMembers)
        .where(eq(participantMembers.id, memberId));
    });

    refreshEvent(eventId);
  });

export const joinByCode = async (input: { inviteCode: string }) =>
  runAction(async () => {
    const { inviteCode } = parseInput(inviteCodeSchema, input);
    const user = await requireUser();

    const [found] = await db
      .select({ id: events.id })
      .from(events)
      .where(eq(events.inviteCode, inviteCode));

    if (!found) throw new UserError("This invite link is no longer valid.");

    await withEventLock(found.id, "share", async (tx, event) => {
      requireStatus(event, ["open"], "This event has already drawn names.");

      const existing = await getMembership(tx, event.id, user.id);

      if (existing?.status === "accepted") return;

      if (existing) {
        await tx
          .update(participantMembers)
          .set({ status: "accepted", respondedAt: new Date() })
          .where(eq(participantMembers.id, existing.id));
      } else {
        await tx.insert(participantMembers).values({
          eventId: event.id,
          userId: user.id,
          status: "accepted",
          respondedAt: new Date(),
        });
      }
    });

    refreshEvent(found.id);

    return { eventId: found.id };
  });

export const respondToInvite = async (input: {
  eventId: string;
  accept: boolean;
}) =>
  runAction(async () => {
    const { eventId, accept } = parseInput(respondToInviteSchema, input);
    const user = await requireUser();

    await withEventLock(eventId, "share", async (tx, event) => {
      const member = await getMembership(tx, eventId, user.id);

      if (member?.status !== "invited") {
        throw new UserError("This invite is no longer pending.");
      }

      requireStatus(event, ["open"], "This event has already drawn names.");

      await tx
        .update(participantMembers)
        .set({
          status: accept ? "accepted" : "declined",
          respondedAt: new Date(),
        })
        .where(eq(participantMembers.id, member.id));
    });

    refreshEvent(eventId);

    return { eventId };
  });

export const leaveEvent = async (eventId: string) =>
  runAction(async () => {
    const { eventId: id } = parseInput(eventIdSchema, { eventId });
    const user = await requireUser();

    await withEventLock(id, "share", async (tx, event) => {
      const member = await getMembership(tx, id, user.id);

      if (member?.status !== "accepted")
        throw new UserError("Event not found.");

      if (member.role === "host") {
        throw new UserError("The host can't leave. Delete the event instead.");
      }

      requireStatus(event, ["open"], "You can't leave after names are drawn.");

      await tx
        .delete(recommendations)
        .where(
          and(
            eq(recommendations.eventId, id),
            eq(recommendations.userId, user.id),
          ),
        );

      await tx
        .delete(participantMembers)
        .where(eq(participantMembers.id, member.id));
    });

    refreshEvent(id);
  });
