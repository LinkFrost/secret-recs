"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";

import { parseInput, runAction } from "~/server/actionUtils";
import { requireUser } from "~/server/auth/currentUser";
import { sendEmail } from "~/server/email/sendEmail";
import { drawEmail } from "~/server/email/templates";
import { drawNamesSchema } from "~/utils/eventUtils";
import { runDraw } from "./runDraw";

type DrawNamesInput = { eventId: string; acknowledgedPendingIds: string[] };

export const drawNames = async (input: DrawNamesInput) =>
  runAction(async () => {
    const { eventId, acknowledgedPendingIds } = parseInput(
      drawNamesSchema,
      input,
    );

    const user = await requireUser();

    const result = await runDraw({
      eventId,
      hostId: user.id,
      acknowledgedPendingIds,
    });

    if (result.status === "needs_confirmation") return result;

    const message = drawEmail({ eventTitle: result.eventTitle, eventId });

    after(async () => {
      await Promise.allSettled(
        result.recipients.map(({ email }) =>
          sendEmail({ to: email, ...message }),
        ),
      );
    });

    revalidatePath("/");
    revalidatePath(`/events/${eventId}`, "layout");

    return { status: "drawn" as const };
  });
