import { z } from "zod";

export const MIN_PARTICIPANTS = 3;

export const eventStatuses = ["open", "drawn", "completed"] as const;

export const memberRoles = ["host", "member"] as const;

export const inviteStatuses = [
  "invited",
  "accepted",
  "declined",
  "expired",
] as const;

export type EventStatus = (typeof eventStatuses)[number];

export const eventStatusLabels = {
  open: "Open for recs",
  drawn: "Names drawn",
  completed: "Completed",
} satisfies Record<EventStatus, string>;

export const eventSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Give your event a title.")
    .max(100, "Keep the title under 100 characters."),
  descriptionMd: z
    .string()
    .trim()
    .max(5000, "Keep the description under 5,000 characters."),
  submissionDeadline: z.date().nullable(),
  reviewDeadline: z.date().nullable(),
});

export type EventValues = z.infer<typeof eventSchema>;

export const eventIdSchema = z.object({ eventId: z.uuid() });

export const inviteCodeSchema = z.object({
  inviteCode: z.string().trim().min(1).max(64),
});

export const searchUsersSchema = z.object({
  eventId: z.uuid(),
  query: z.string().trim().min(2).max(80),
});

export const inviteUserSchema = z.object({
  eventId: z.uuid(),
  userId: z.uuid(),
});

export const memberActionSchema = z.object({
  eventId: z.uuid(),
  memberId: z.uuid(),
});

export const respondToInviteSchema = z.object({
  eventId: z.uuid(),
  accept: z.boolean(),
});

export const drawNamesSchema = z.object({
  eventId: z.uuid(),
  acknowledgedPendingIds: z.array(z.uuid()),
});

export const deleteEventSchema = z.object({
  eventId: z.uuid(),
  confirmTitle: z.string(),
});
