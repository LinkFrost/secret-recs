import "server-only";

import { and, eq } from "drizzle-orm";

import { UserError } from "~/server/actionUtils";
import { db, type Queryable, type Transaction } from "~/server/db";
import { events, participantMembers } from "~/server/db/schema";
import { type EventStatus } from "~/utils/eventUtils";

export const getEvent = async (client: Queryable, eventId: string) => {
  const [event] = await client
    .select()
    .from(events)
    .where(eq(events.id, eventId));

  return event;
};

export const getMembership = async (
  client: Queryable,
  eventId: string,
  userId: string,
) => {
  const [member] = await client
    .select()
    .from(participantMembers)
    .where(
      and(
        eq(participantMembers.eventId, eventId),
        eq(participantMembers.userId, userId),
      ),
    );

  return member;
};

export const requireAcceptedMember = async (
  client: Queryable,
  eventId: string,
  userId: string,
) => {
  const event = await getEvent(client, eventId);
  const member = await getMembership(client, eventId, userId);

  if (!event || member?.status !== "accepted") {
    throw new UserError("Event not found.");
  }

  return { event, member };
};

export const requireHost = async (
  client: Queryable,
  eventId: string,
  userId: string,
) => {
  const result = await requireAcceptedMember(client, eventId, userId);

  if (result.member.role !== "host") {
    throw new UserError("Only the host can do that.");
  }

  return result;
};

export const requireStatus = (
  event: { status: EventStatus },
  statuses: EventStatus[],
  message: string,
) => {
  if (!statuses.includes(event.status)) throw new UserError(message);
};

// The draw holds an exclusive lock on the event row. Everything that changes
// membership, recs or reviews takes a shared lock so it cannot interleave
// with a draw.
export const withEventLock = async <T>(
  eventId: string,
  mode: "update" | "share",
  run: (
    tx: Transaction,
    event: NonNullable<Awaited<ReturnType<typeof getEvent>>>,
  ) => Promise<T>,
) =>
  db.transaction(async (tx) => {
    const [event] = await tx
      .select()
      .from(events)
      .where(eq(events.id, eventId))
      .for(mode);

    if (!event) throw new UserError("Event not found.");

    return run(tx, event);
  });
