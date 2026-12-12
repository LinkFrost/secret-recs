import "server-only";

import { unstable_rethrow } from "next/navigation";
import { type z } from "zod";

import { type ActionResult } from "~/utils/actionUtils";

export class UserError extends Error {}

export const parseInput = <S extends z.ZodType>(schema: S, input: unknown) => {
  const result = schema.safeParse(input);

  if (!result.success) {
    throw new UserError(result.error.issues[0]?.message ?? "Invalid input.");
  }

  return result.data;
};

// Server action errors lose their message in production, so expected failures
// are returned as results instead of thrown.
export const runAction = async <T>(
  run: () => Promise<T>,
): Promise<ActionResult<T>> => {
  try {
    return { ok: true, data: await run() };
  } catch (error) {
    unstable_rethrow(error);

    if (error instanceof UserError) return { ok: false, error: error.message };

    console.error(error);

    return { ok: false, error: "Something went wrong. Please try again." };
  }
};
