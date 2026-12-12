import "server-only";

import { randomInt } from "node:crypto";

import { MIN_PARTICIPANTS } from "~/utils/eventUtils";

type Entry = { userId: string; recommendationId: string };

const secureShuffle = <T>(items: readonly T[]) => {
  const shuffled = [...items];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);

    [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
  }

  return shuffled;
};

// Each person gets the rec of the next person in a shuffled ring, so nobody
// can be assigned their own rec and no retry loop is needed.
export const buildAssignments = (entries: readonly Entry[]) => {
  if (entries.length < MIN_PARTICIPANTS) {
    throw new Error(`Need at least ${MIN_PARTICIPANTS} participants.`);
  }

  const order = secureShuffle(entries);

  return order.map((giver, i) => ({
    assignedUserId: giver.userId,
    recommendationId: order[(i + 1) % order.length]!.recommendationId,
  }));
};
