import "server-only";

import { eq } from "drizzle-orm";

import { db } from "~/server/db";
import { isUniqueViolation } from "~/server/db/errors";
import { users } from "~/server/db/schema";

export type ClerkUserData = {
  clerkId: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  imageUrl: string | null;
};

const MAX_USERNAME_ATTEMPTS = 25;

export const deriveUsernameBase = (email: string) => {
  const localPart = email.split("@")[0]?.toLowerCase() ?? "";

  const cleaned = localPart
    .replace(/[^a-z0-9._-]/g, "-")
    .replace(/^[._-]+|[._-]+$/g, "")
    .slice(0, 40);

  return cleaned || "user";
};

export const upsertUser = async (data: ClerkUserData) => {
  const clerkFields = {
    email: data.email,
    firstName: data.firstName,
    lastName: data.lastName,
    imageUrl: data.imageUrl,
  };

  const [existing] = await db
    .update(users)
    .set(clerkFields)
    .where(eq(users.clerkId, data.clerkId))
    .returning();

  if (existing) return existing;

  const base = deriveUsernameBase(data.email);

  for (let attempt = 1; attempt <= MAX_USERNAME_ATTEMPTS; attempt++) {
    const username = attempt === 1 ? base : `${base}-${attempt}`;

    try {
      const [created] = await db
        .insert(users)
        .values({ clerkId: data.clerkId, username, ...clerkFields })
        .onConflictDoUpdate({ target: users.clerkId, set: clerkFields })
        .returning();

      if (created) return created;
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
    }
  }

  throw new Error("Could not allocate a username.");
};

export const markUserDeleted = async (clerkId: string) => {
  await db
    .update(users)
    .set({ deletedAt: new Date() })
    .where(eq(users.clerkId, clerkId));
};
