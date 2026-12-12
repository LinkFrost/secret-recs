"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { parseInput, runAction, UserError } from "~/server/actionUtils";
import { requireUser } from "~/server/auth/currentUser";
import { recommendations } from "~/server/db/schema";
import {
  getMembership,
  requireStatus,
  withEventLock,
} from "~/server/events/access";
import { eventIdSchema } from "~/utils/eventUtils";
import {
  recommendationSchema,
  sourceForType,
  type RecommendationValues,
} from "~/utils/recommendationUtils";

const refreshEvent = (eventId: string) => {
  revalidatePath("/");
  revalidatePath(`/events/${eventId}`, "layout");
};

export const upsertRecommendation = async (
  eventId: string,
  input: RecommendationValues,
) =>
  runAction(async () => {
    const { eventId: id } = parseInput(eventIdSchema, { eventId });
    const values = parseInput(recommendationSchema, input);
    const user = await requireUser();

    // Keep external ids only when they came from the API that serves the type.
    const hasExternal =
      values.externalSource !== null &&
      values.externalId !== null &&
      sourceForType[values.type] === values.externalSource;

    const fields = {
      title: values.title,
      type: values.type,
      descriptionMd: values.descriptionMd || null,
      recommendationReason: values.recommendationReason || null,
      externalSource: hasExternal ? values.externalSource : null,
      externalId: hasExternal ? values.externalId : null,
      imageUrl: values.imageUrl || null,
      releaseYear: values.releaseYear ? Number(values.releaseYear) : null,
      creator: values.creator || null,
      url: values.url || null,
    };

    await withEventLock(id, "share", async (tx, event) => {
      const member = await getMembership(tx, id, user.id);

      if (member?.status !== "accepted")
        throw new UserError("Event not found.");

      requireStatus(event, ["open"], "Recs are locked once names are drawn.");

      await tx
        .insert(recommendations)
        .values({ eventId: id, userId: user.id, ...fields })
        .onConflictDoUpdate({
          target: [recommendations.eventId, recommendations.userId],
          set: fields,
        });
    });

    refreshEvent(id);
  });

export const deleteRecommendation = async (eventId: string) =>
  runAction(async () => {
    const { eventId: id } = parseInput(eventIdSchema, { eventId });
    const user = await requireUser();

    await withEventLock(id, "share", async (tx, event) => {
      const member = await getMembership(tx, id, user.id);

      if (member?.status !== "accepted")
        throw new UserError("Event not found.");

      requireStatus(event, ["open"], "Recs are locked once names are drawn.");

      await tx
        .delete(recommendations)
        .where(
          and(
            eq(recommendations.eventId, id),
            eq(recommendations.userId, user.id),
          ),
        );
    });

    refreshEvent(id);
  });
