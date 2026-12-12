"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { parseInput, runAction, UserError } from "~/server/actionUtils";
import { requireUser } from "~/server/auth/currentUser";
import { userFields } from "~/server/db/userFields";
import {
  assignments,
  recommendations,
  reviews,
  users,
} from "~/server/db/schema";
import { requireStatus, withEventLock } from "~/server/events/access";
import { reviewSchema, type ReviewValues } from "~/utils/reviewUtils";

export const upsertReview = async (eventId: string, input: ReviewValues) =>
  runAction(async () => {
    const { eventId: id } = parseInput(z.object({ eventId: z.uuid() }), {
      eventId,
    });

    const values = parseInput(reviewSchema, input);
    const user = await requireUser();

    const result = await withEventLock(id, "share", async (tx, event) => {
      requireStatus(
        event,
        ["drawn", "completed"],
        "Names haven't been drawn yet.",
      );

      const [assignment] = await tx
        .select({
          id: assignments.id,
          recommendationId: assignments.recommendationId,
          recommenderId: recommendations.userId,
        })
        .from(assignments)
        .innerJoin(
          recommendations,
          eq(recommendations.id, assignments.recommendationId),
        )
        .where(
          and(
            eq(assignments.eventId, id),
            eq(assignments.assignedUserId, user.id),
          ),
        );

      if (!assignment)
        throw new UserError("You don't have an assignment here.");

      const fields = { score: values.score, reviewMd: values.reviewMd || null };

      const [existing] = await tx
        .select({ id: reviews.id })
        .from(reviews)
        .where(eq(reviews.assignmentId, assignment.id));

      if (existing) {
        await tx.update(reviews).set(fields).where(eq(reviews.id, existing.id));
      } else {
        await tx
          .insert(reviews)
          .values({ assignmentId: assignment.id, ...fields });
      }

      const [recommender] = await tx
        .select(userFields)
        .from(users)
        .where(eq(users.id, assignment.recommenderId));

      return {
        firstReview: !existing,
        recommendationId: assignment.recommendationId,
        recommender: recommender ?? null,
      };
    });

    revalidatePath("/");
    revalidatePath(`/events/${id}`, "layout");

    return result;
  });
