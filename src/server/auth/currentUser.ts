import "server-only";

import { auth, currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { cache } from "react";

import { UserError } from "~/server/actionUtils";
import { db } from "~/server/db";
import { users } from "~/server/db/schema";
import { upsertUser } from "./syncUser";

// Falls back to creating the row from Clerk when the user.created webhook has
// not arrived yet.
export const getCurrentUser = cache(async () => {
  const { userId } = await auth();

  if (!userId) return null;

  const [existing] = await db
    .select()
    .from(users)
    .where(eq(users.clerkId, userId));

  if (existing) return existing;

  const clerkUser = await currentUser();
  const email = clerkUser?.primaryEmailAddress?.emailAddress;

  if (!clerkUser || !email) {
    console.error(
      "Signed in with Clerk but no primary email was found.",
      userId,
    );

    return null;
  }

  return upsertUser({
    clerkId: clerkUser.id,
    email,
    firstName: clerkUser.firstName,
    lastName: clerkUser.lastName,
    imageUrl: clerkUser.imageUrl,
  });
});

export const requireUser = async () => {
  const user = await getCurrentUser();

  if (!user) throw new UserError("Sign in to continue.");

  return user;
};

export const requirePageUser = async () => {
  const user = await getCurrentUser();

  if (!user) redirect("/");

  return user;
};
