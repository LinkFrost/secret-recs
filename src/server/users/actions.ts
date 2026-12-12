"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { parseInput, runAction } from "~/server/actionUtils";
import { requireUser } from "~/server/auth/currentUser";
import { db } from "~/server/db";
import { users } from "~/server/db/schema";
import { bioSchema, type BioValues } from "~/utils/userUtils";

export const updateBio = async (input: BioValues) =>
  runAction(async () => {
    const { bio } = parseInput(bioSchema, input);
    const user = await requireUser();

    await db
      .update(users)
      .set({ bio: bio || null })
      .where(eq(users.id, user.id));

    revalidatePath(`/u/${user.username}`);
  });
