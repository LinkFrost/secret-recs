import { customAlphabet } from "nanoid";

export const generateInviteCode = customAlphabet(
  "abcdefghijkmnpqrstuvwxyz23456789",
  10,
);
