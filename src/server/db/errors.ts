const getErrorCode = (error: unknown): string | undefined => {
  if (typeof error !== "object" || error === null) return undefined;

  if ("code" in error && typeof error.code === "string") return error.code;

  if ("cause" in error) return getErrorCode(error.cause);

  return undefined;
};

export const isUniqueViolation = (error: unknown) =>
  getErrorCode(error) === "23505";
