import { relations, sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { eventStatuses, inviteStatuses, memberRoles } from "~/utils/eventUtils";
import { mediaSources, mediaTypes } from "~/utils/recommendationUtils";

export const eventStatus = pgEnum("event_status", eventStatuses);

export const memberRole = pgEnum("member_role", memberRoles);

export const inviteStatus = pgEnum("invite_status", inviteStatuses);

export const mediaType = pgEnum("media_type", mediaTypes);

export const mediaSource = pgEnum("media_source", mediaSources);

const createdAt = timestamp({ withTimezone: true }).notNull().defaultNow();

const updatedAt = timestamp({ withTimezone: true })
  .notNull()
  .defaultNow()
  .$onUpdate(() => new Date());

/**
 * Clerk-owned columns (written by the webhook): clerkId, firstName, lastName,
 * email, imageUrl. App-owned columns, never written by the webhook: username
 * (derived once from the email) and bio.
 */
export const users = pgTable(
  "users",
  {
    id: uuid().primaryKey().defaultRandom(),
    clerkId: text().notNull().unique(),
    username: text().notNull().unique(),
    firstName: text(),
    lastName: text(),
    email: text().notNull(),
    imageUrl: text(),
    bio: text(),
    deletedAt: timestamp({ withTimezone: true }),
    createdAt,
    updatedAt,
  },
  (t) => [
    index("users_email_lower_idx").on(sql`lower(${t.email})`),
    index("users_name_lower_idx").on(
      sql`lower(coalesce(${t.firstName}, '') || ' ' || coalesce(${t.lastName}, ''))`,
    ),
  ],
);

export const events = pgTable(
  "events",
  {
    id: uuid().primaryKey().defaultRandom(),
    title: text().notNull(),
    descriptionMd: text(),
    status: eventStatus().notNull().default("open"),
    inviteCode: text().notNull().unique(),
    createdById: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    submissionDeadline: timestamp({ withTimezone: true }),
    reviewDeadline: timestamp({ withTimezone: true }),
    drawnAt: timestamp({ withTimezone: true }),
    recommendersRevealedAt: timestamp({ withTimezone: true }),
    completedAt: timestamp({ withTimezone: true }),
    createdAt,
    updatedAt,
  },
  (t) => [index("events_created_by_idx").on(t.createdById)],
);

export const participantMembers = pgTable(
  "participant_members",
  {
    id: uuid().primaryKey().defaultRandom(),
    eventId: uuid()
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    role: memberRole().notNull().default("member"),
    status: inviteStatus().notNull(),
    invitedById: uuid().references(() => users.id, { onDelete: "set null" }),
    respondedAt: timestamp({ withTimezone: true }),
    createdAt,
    updatedAt,
  },
  (t) => [
    uniqueIndex("participant_members_event_user_uniq").on(t.eventId, t.userId),
    index("participant_members_user_idx").on(t.userId),
  ],
);

export const recommendations = pgTable(
  "recommendations",
  {
    id: uuid().primaryKey().defaultRandom(),
    eventId: uuid()
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    title: text().notNull(),
    type: mediaType().notNull(),
    descriptionMd: text(),
    recommendationReason: text(),
    externalSource: mediaSource(),
    externalId: text(),
    imageUrl: text(),
    releaseYear: integer(),
    creator: text(),
    url: text(),
    createdAt,
    updatedAt,
  },
  (t) => [
    uniqueIndex("recommendations_event_user_uniq").on(t.eventId, t.userId),
  ],
);

export const assignments = pgTable(
  "assignments",
  {
    id: uuid().primaryKey().defaultRandom(),
    eventId: uuid()
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    recommendationId: uuid()
      .notNull()
      .unique()
      .references(() => recommendations.id, { onDelete: "cascade" }),
    assignedUserId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    createdAt,
  },
  (t) => [
    uniqueIndex("assignments_event_assignee_uniq").on(
      t.eventId,
      t.assignedUserId,
    ),
    index("assignments_assignee_idx").on(t.assignedUserId),
  ],
);

export const reviews = pgTable(
  "reviews",
  {
    id: uuid().primaryKey().defaultRandom(),
    // RESTRICT makes the database refuse to delete an assignment that has a
    // review, so a re-draw can never silently wipe reviews.
    assignmentId: uuid()
      .notNull()
      .unique()
      .references(() => assignments.id, { onDelete: "restrict" }),
    score: smallint().notNull(),
    reviewMd: text(),
    createdAt,
    updatedAt,
  },
  (t) => [check("reviews_score_range", sql`${t.score} BETWEEN 1 AND 10`)],
);

export const usersRelations = relations(users, ({ many }) => ({
  memberships: many(participantMembers, { relationName: "member" }),
  hostedEvents: many(events),
  recommendations: many(recommendations),
  assignments: many(assignments),
}));

export const eventsRelations = relations(events, ({ one, many }) => ({
  createdBy: one(users, {
    fields: [events.createdById],
    references: [users.id],
  }),
  members: many(participantMembers),
  recommendations: many(recommendations),
  assignments: many(assignments),
}));

export const participantMembersRelations = relations(
  participantMembers,
  ({ one }) => ({
    event: one(events, {
      fields: [participantMembers.eventId],
      references: [events.id],
    }),
    user: one(users, {
      fields: [participantMembers.userId],
      references: [users.id],
      relationName: "member",
    }),
    invitedBy: one(users, {
      fields: [participantMembers.invitedById],
      references: [users.id],
    }),
  }),
);

export const recommendationsRelations = relations(
  recommendations,
  ({ one }) => ({
    event: one(events, {
      fields: [recommendations.eventId],
      references: [events.id],
    }),
    recommender: one(users, {
      fields: [recommendations.userId],
      references: [users.id],
    }),
    assignment: one(assignments),
  }),
);

export const assignmentsRelations = relations(assignments, ({ one }) => ({
  event: one(events, {
    fields: [assignments.eventId],
    references: [events.id],
  }),
  recommendation: one(recommendations, {
    fields: [assignments.recommendationId],
    references: [recommendations.id],
  }),
  assignee: one(users, {
    fields: [assignments.assignedUserId],
    references: [users.id],
  }),
  review: one(reviews),
}));

export const reviewsRelations = relations(reviews, ({ one }) => ({
  assignment: one(assignments, {
    fields: [reviews.assignmentId],
    references: [assignments.id],
  }),
}));
