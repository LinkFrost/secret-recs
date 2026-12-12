import { z } from "zod";

export const BIO_MAX_LENGTH = 280;

export const bioSchema = z.object({
  bio: z
    .string()
    .trim()
    .max(BIO_MAX_LENGTH, `Keep your bio under ${BIO_MAX_LENGTH} characters.`),
});

export type BioValues = z.infer<typeof bioSchema>;

export type PublicUser = {
  id: string;
  username: string;
  firstName: string | null;
  lastName: string | null;
  imageUrl: string | null;
  deletedAt: Date | null;
};

type NameFields = Pick<PublicUser, "username" | "firstName" | "lastName"> & {
  deletedAt?: Date | null;
};

export const getDisplayName = ({
  firstName,
  lastName,
  username,
  deletedAt,
}: NameFields) =>
  deletedAt
    ? "Former member"
    : [firstName, lastName].filter(Boolean).join(" ") || username;

export const getInitials = (user: NameFields) =>
  getDisplayName(user)
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

export const searchUsersQuerySchema = z.object({
  query: z.string().trim().min(2).max(80),
});
