# Secret Recs: Data Model & Draw Algorithm

Implementation reference for the database schema, the rules it enforces, and the draw.

**Stack:** Next.js (App Router, TypeScript) · Tailwind CSS v4 · shadcn/ui · Neon Postgres · Drizzle ORM · Clerk (Google only) · Zod · Nodemailer · Vercel · pnpm

UI plan and theme: see [`ui-plan.md`](./ui-plan.md).

---

## 1. Concepts

| Term | Meaning |
|---|---|
| **Event** | A group exchange. Created by a host, people join, everyone submits one rec, then names are drawn. |
| **Participant** | A user attached to an event. They are either invited (pending) or have accepted. Only **accepted** participants count. |
| **Recommendation** | The single piece of media a participant submits to an event. |
| **Assignment** | The result of the draw: participant X must check out recommendation R. Nobody is assigned their own rec. |
| **Review** | The assignee's 0.5–5★ score and write-up for their assignment. |
| **Reveal** | Showing an assignee who recommended their media. This happens per user (after they post their review) or for the whole event (when the host reveals everyone). |

---

## 2. Event lifecycle

```
          ┌───────────── re-draw (only if no reviews exist) ─────────────┐
          ▼                                                               │
 ┌──────────────┐   draw (host)   ┌──────────────┐  complete (host)  ┌────┴───────┐
 │     open     │ ──────────────▶ │    drawn     │ ────────────────▶ │ completed  │
 └──────────────┘                 └──────────────┘                   └────────────┘
  - host invites / users join      - assignees check out media        - archive; membership & recs
  - submit / edit recs             - write reviews                      stay locked
  - leave the event                - host may reveal all recommenders - late reviews still allowed
```

- **open**: the host can invite users. Anyone can join by invite code. Invitees can accept or decline. Accepted members can submit or edit their rec, and can leave.
- **drawn**: membership and recs are locked. Assignees post reviews. The host can re-draw only while **zero** reviews exist for the event and the recommenders haven't been revealed.
- **completed**: archive state. Membership and recs stay locked, but assignees can **still post or edit reviews**, so late finishers aren't shut out.
- **Reveal-all** is a separate timestamp (`events.recommenders_revealed_at`), not a status. The host can trigger it while the event is `drawn` or `completed`. It also unlocks reading everyone's reviews (§6).

---

## 3. Drizzle schema

`src/server/db/schema.ts`

Columns are written in camelCase and mapped to snake_case through `casing: 'snake_case'`. Set that in both `drizzle.config.ts` and the `drizzle()` client.

```ts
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

/* ───────────────────────── Enums ───────────────────────── */

export const eventStatus = pgEnum("event_status", ["open", "drawn", "completed"]);

export const memberRole = pgEnum("member_role", ["host", "member"]);

/**
 * invited  – host/member sent an invite via user search, awaiting response
 * accepted – full participant (host, invite-code joins, accepted invites)
 * declined – invitee said no (row kept so it can be re-invited by flipping back to `invited`)
 * expired  – invite was still pending when names were drawn
 */
export const inviteStatus = pgEnum("invite_status", [
  "invited",
  "accepted",
  "declined",
  "expired",
]);

export const mediaType = pgEnum("media_type", ["movie", "show", "game", "book", "other"]);

/** Null on a recommendation = manually entered. See §9 for which API serves which type. */
export const mediaSource = pgEnum("media_source", ["tmdb", "igdb", "open_library"]);

/* ──────────────────────── Helpers ──────────────────────── */

const createdAt = timestamp({ withTimezone: true }).notNull().defaultNow();
const updatedAt = timestamp({ withTimezone: true })
  .notNull()
  .defaultNow()
  .$onUpdate(() => new Date());

/* ───────────────────────── Users ───────────────────────── */

/**
 * Synced from Clerk webhooks (user.created / user.updated / user.deleted).
 * Clerk-owned columns: clerkId, firstName, lastName, email, imageUrl.
 * App-derived:         username – set ONCE on first insert, never rewritten by webhooks.
 * App-owned:           bio
 *
 * username = lowercased email local part (ari.smith@gmail.com → "ari.smith"), used for
 * profile URLs (/u/:username). Google Workspace accounts on other domains can share a local
 * part with a Gmail user (ari@acme.com vs ari@gmail.com), so on a unique conflict append a
 * numeric suffix ("ari-2"). Kept stable if the email later changes, so profile links don't break.
 * App-owned columns:   bio  ← webhook upserts must NEVER write this.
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
    deletedAt: timestamp({ withTimezone: true }), // soft delete on user.deleted
    createdAt,
    updatedAt,
  },
  (t) => [
    index("users_email_lower_idx").on(sql`lower(${t.email})`),
    index("users_name_lower_idx").on(sql`lower(${t.firstName} || ' ' || ${t.lastName})`),
  ],
);

/* ───────────────────────── Events ──────────────────────── */

export const events = pgTable(
  "events",
  {
    id: uuid().primaryKey().defaultRandom(),
    title: text().notNull(),
    descriptionMd: text(),
    status: eventStatus().notNull().default("open"),
    inviteCode: text().notNull().unique(), // random, URL-safe, e.g. nanoid(10) → /join/:code
    createdById: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    submissionDeadline: timestamp({ withTimezone: true }), // informational only, never triggers an automatic draw
    reviewDeadline: timestamp({ withTimezone: true }), // informational (could drive reminder emails later)
    drawnAt: timestamp({ withTimezone: true }),
    recommendersRevealedAt: timestamp({ withTimezone: true }), // host "reveal all"
    completedAt: timestamp({ withTimezone: true }),
    createdAt,
    updatedAt,
  },
  (t) => [index("events_created_by_idx").on(t.createdById)],
);

/* ─────────────────── Participant members ────────────────── */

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
    invitedById: uuid().references(() => users.id, { onDelete: "set null" }), // null = joined via invite code / is host
    respondedAt: timestamp({ withTimezone: true }), // when accepted/declined
    createdAt, // when invited or joined
    updatedAt,
  },
  (t) => [
    uniqueIndex("participant_members_event_user_uniq").on(t.eventId, t.userId),
    index("participant_members_user_idx").on(t.userId), // "my events" / "my invites"
  ],
);

/* ──────────────────── Recommendations ──────────────────── */

export const recommendations = pgTable(
  "recommendations",
  {
    id: uuid().primaryKey().defaultRandom(),
    eventId: uuid()
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    userId: uuid() // the recommender – SECRET, see §6
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    title: text().notNull(),
    type: mediaType().notNull(),
    descriptionMd: text(),
    recommendationReason: text(),

    // External metadata (all nullable; null source = manual entry). Sources and field mapping: §9
    externalSource: mediaSource(),
    externalId: text(),
    imageUrl: text(),
    releaseYear: integer(),
    creator: text(), // director / author / studio / showrunner
    url: text(),

    createdAt,
    updatedAt,
  },
  (t) => [uniqueIndex("recommendations_event_user_uniq").on(t.eventId, t.userId)],
);

/* ────────────────────── Assignments ────────────────────── */

export const assignments = pgTable(
  "assignments",
  {
    id: uuid().primaryKey().defaultRandom(),
    eventId: uuid()
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    recommendationId: uuid()
      .notNull()
      .unique() // each rec is assigned to exactly one person
      .references(() => recommendations.id, { onDelete: "cascade" }),
    assignedUserId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    createdAt,
  },
  (t) => [
    uniqueIndex("assignments_event_assignee_uniq").on(t.eventId, t.assignedUserId),
    index("assignments_assignee_idx").on(t.assignedUserId), // "my assignments" across events
  ],
);

/* ──────────────────────── Reviews ──────────────────────── */

export const reviews = pgTable(
  "reviews",
  {
    id: uuid().primaryKey().defaultRandom(),
    assignmentId: uuid()
      .notNull()
      .unique() // one review per assignment
      // RESTRICT: the DB refuses to delete an assignment that has a review,
      // so a re-draw can never silently wipe reviews (see §5).
      .references(() => assignments.id, { onDelete: "restrict" }),
    score: smallint().notNull(), // half-star units: 1 = 0.5★ … 10 = 5★
    reviewMd: text(),
    createdAt,
    updatedAt,
  },
  (t) => [check("reviews_score_range", sql`${t.score} BETWEEN 1 AND 10`)],
);

/* ─────────────────────── Relations ─────────────────────── */

export const usersRelations = relations(users, ({ many }) => ({
  memberships: many(participantMembers, { relationName: "member" }),
  hostedEvents: many(events),
  recommendations: many(recommendations),
  assignments: many(assignments),
}));

export const eventsRelations = relations(events, ({ one, many }) => ({
  createdBy: one(users, { fields: [events.createdById], references: [users.id] }),
  members: many(participantMembers),
  recommendations: many(recommendations),
  assignments: many(assignments),
}));

export const participantMembersRelations = relations(participantMembers, ({ one }) => ({
  event: one(events, { fields: [participantMembers.eventId], references: [events.id] }),
  user: one(users, {
    fields: [participantMembers.userId],
    references: [users.id],
    relationName: "member",
  }),
  invitedBy: one(users, { fields: [participantMembers.invitedById], references: [users.id] }),
}));

export const recommendationsRelations = relations(recommendations, ({ one }) => ({
  event: one(events, { fields: [recommendations.eventId], references: [events.id] }),
  recommender: one(users, { fields: [recommendations.userId], references: [users.id] }),
  assignment: one(assignments),
}));

export const assignmentsRelations = relations(assignments, ({ one }) => ({
  event: one(events, { fields: [assignments.eventId], references: [events.id] }),
  recommendation: one(recommendations, {
    fields: [assignments.recommendationId],
    references: [recommendations.id],
  }),
  assignee: one(users, { fields: [assignments.assignedUserId], references: [users.id] }),
  review: one(reviews),
}));

export const reviewsRelations = relations(reviews, ({ one }) => ({
  assignment: one(assignments, { fields: [reviews.assignmentId], references: [assignments.id] }),
}));
```

### DB client note: transactions on Neon

The draw needs an **interactive transaction** with row locking. The `drizzle-orm/neon-http` driver can't do that: it only supports non-interactive `batch`. Use the WebSocket driver:

```ts
// src/server/db/index.ts
import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle({ client: pool, schema, casing: "snake_case" });
```

On Node 22+ the native `WebSocket` works as-is. On older runtimes, set `neonConfig.webSocketConstructor = ws`.

---

## 4. Invariants & where each is enforced

| Rule | Enforced by |
|---|---|
| One membership row per user per event | `participant_members_event_user_uniq` |
| One rec per user per event | `recommendations_event_user_uniq` |
| Each rec assigned once | `assignments.recommendation_id` unique |
| Each participant assigned once per event | `assignments_event_assignee_uniq` |
| One review per assignment | `reviews.assignment_id` unique |
| Score is 0.5–5★ in half steps | `reviews_score_range` check (1–10) |
| Re-draw impossible once a review exists | App check **and** `reviews.assignment_id` `ON DELETE RESTRICT` |
| Nobody is assigned their own rec | Draw algorithm (§5). A check constraint can't look across tables. |
| Only accepted participants can submit recs | Server action: membership `status = 'accepted'` and event `status = 'open'` |
| Recs and membership locked after the draw | Server actions reject mutations unless event `status = 'open'` |
| Reviews only by the assignee, only after the draw (still allowed after `completed`) | Server action: `assignment.assigned_user_id = me` and event `status IN ('drawn','completed')` |
| Only the host can invite, revoke invites or remove members | Server action: caller's membership `role = 'host'` |
| Others' reviews are readable only after reveal-all | `canSeeReview` helper (§6) |
| Exactly one host per event | Insert host row (`role='host'`, `status='accepted'`) in the same transaction as the event. The host can't leave. |

### Deleting an event

`reviews → assignments` is `RESTRICT`, so deleting an event whose reviews exist has to run in one transaction: delete the event's reviews first, then the event. Everything else cascades from `events`.

### Membership flows

| Action | Effect on `participant_members` |
|---|---|
| Host creates event | Insert `{ role: 'host', status: 'accepted' }` |
| Host invites via user search (**host only**) | Insert `{ status: 'invited', invitedById }`. If a `declined` or `expired` row exists, update it back to `invited`. Send an email via Nodemailer. |
| Join via invite code | Insert `{ status: 'accepted' }`. If an `invited` row exists, update it to `accepted`. |
| Accept / decline invite | Update `status`, set `respondedAt` |
| Leave (open only) | Delete the membership row and that user's rec |
| Host revokes invite / removes member (open only) | Delete the row (and the rec, if any) |

All membership changes require event `status = 'open'`.

### User search

- Search non-deleted users by name (`ILIKE` on `lower(first || ' ' || last)`) or exact email.
- Exclude users who already have an `invited` or `accepted` row for the event.
- Results show **name + avatar only**. Never return other users' emails to the client.
- At this scale the indexes above are enough. If search gets slow, add `pg_trgm` later.

### Clerk webhook sync

- `user.created` / `user.updated` → upsert on `clerkId`, writing only the Clerk-owned columns (never `bio` or `username`). On first insert, derive `username` from the email local part, adding a suffix if it's taken.
- `user.deleted` → set `deletedAt`. Rows stay so other people's events are unaffected. The UI shows "Former member".
- **Race fallback:** a new user can reach the app before the webhook arrives. Use a `getOrCreateCurrentUser()` helper that upserts from `currentUser()` when no row exists for the Clerk ID.

---

## 5. The draw algorithm

### Preconditions (all checked inside the transaction)

1. The caller is the event host.
2. Event `status = 'open'` (first draw) or `status = 'drawn'` (re-draw).
3. Let **P** be the members with `status = 'accepted'`. Require **|P| ≥ 3**.
4. **Every** member of P has a recommendation, and no recs exist from users outside P.
5. Re-draw only: **zero** reviews exist for this event's assignments, and `recommenders_revealed_at` is still null. Once everyone has been revealed, a re-draw would contradict what people have already seen.

### Pending invites: host confirmation step

Pending (`invited`) invites **don't block** the draw, so one unresponsive invitee can't stall the group. The host does have to **confirm explicitly** before those invites expire:

1. The host clicks "Draw names". If any invites are pending, the UI opens a confirmation dialog listing those users: "These people haven't responded and will be left out: Sam, Priya. Draw anyway?"
2. On confirm, the client calls `drawNames({ eventId, acknowledgedPendingIds })`, passing the membership IDs it showed.
3. Inside the transaction, the server reloads the pending set and compares it with `acknowledgedPendingIds`. If they differ (for example, someone accepted or declined in the meantime), it **aborts without drawing** and returns `{ status: 'needs_confirmation', pending: [...] }` so the dialog can refresh.
4. If they match, the draw proceeds and those rows are set to `expired`.

If nobody is pending, `acknowledgedPendingIds` is `[]` and no dialog is shown.

### Assignment: shuffled cycle

Shuffle the participants with a cryptographically secure Fisher–Yates, then give each person the rec of the **next** person in the shuffled order, wrapping around at the end:

```
shuffled:  [ Dana, Ari, Cole, Bea ]
Dana  gets  Ari's  rec
Ari   gets  Cole's rec
Cole  gets  Bea's  rec
Bea   gets  Dana's rec   ← wraps around
```

Why this approach:

- **Always valid.** With n ≥ 3, nobody can ever get their own rec. There's no retry loop.
- **One closed chain, no mutual swaps.** Two people never simply trade recs. The chain also gives a nice reveal at the end: "Dana → Ari → Cole → Bea → Dana".
- **Uniform over all possible chains**, given a uniform shuffle. Use `crypto.randomInt`, not `Math.random`.

(Alternative considered: rejection-sample random permutations until there are no fixed points. That gives a uniform derangement, including mutual swaps, at the cost of about e ≈ 2.7 tries on average. It's not needed here.)

```ts
// src/server/draw/buildAssignments.ts
import { randomInt } from "node:crypto";

import { MIN_PARTICIPANTS } from "~/utils/eventUtils";

type Entry = { userId: string; recommendationId: string };

const secureShuffle = <T,>(items: readonly T[]) => {
  const shuffled = [...items];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);

    [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
  }

  return shuffled;
};

export const buildAssignments = (entries: readonly Entry[]) => {
  if (entries.length < MIN_PARTICIPANTS) {
    throw new Error(`Need at least ${MIN_PARTICIPANTS} participants.`);
  }

  const order = secureShuffle(entries);

  return order.map((giver, i) => ({
    assignedUserId: giver.userId,
    recommendationId: order[(i + 1) % order.length]!.recommendationId,
  }));
};
```

### Transaction steps (`drawNames({ eventId, acknowledgedPendingIds })` server action)

Implemented as `runDraw` in `src/server/draw/runDraw.ts` (the transaction) and `drawNames` in `src/server/draw/actions.ts` (auth, emails, revalidation).

```
1.  auth → getOrCreateCurrentUser()
2.  BEGIN
3.  SELECT * FROM events WHERE id = $eventId FOR UPDATE      -- serializes concurrent draws
4.  assert caller is host; assert status IN ('open','drawn')
5.  load accepted members + recs; assert |P| ≥ 3 and every member has exactly one rec
5b. load pending ('invited') member ids; if set ≠ acknowledgedPendingIds:
       ROLLBACK and return { status: 'needs_confirmation', pending }
6.  if status = 'drawn' (re-draw):
       assert NOT EXISTS (reviews for this event's assignments)
       remember previous assignment map; DELETE FROM assignments WHERE event_id = $eventId
         (RESTRICT FK makes this fail if a review slipped in — the tx aborts safely)
7.  UPDATE participant_members SET status='expired' WHERE event_id=$eventId AND status='invited'
8.  rows = buildAssignments(entries)
       re-draw only: if rows equals the previous map, rebuild (with n = 3 there are only 2
       possible chains, so this matters)
9.  INSERT INTO assignments rows
10. UPDATE events SET status='drawn', drawn_at=now()
11. COMMIT
12. after(() => send "names have been drawn" emails)   -- next/server `after`, Node runtime
```

**Race with review creation:** the `createReview` action should `SELECT ... FROM events WHERE id = $1 FOR SHARE` (or recheck status) inside its own transaction. It then can't interleave with a re-draw holding `FOR UPDATE`. The `RESTRICT` FK is the backstop.

**Emails** go out after the commit, so a failed send never rolls back a draw. Each email says only "you've been assigned something, go look". Don't include the rec details or the recommender.

---

## 6. Secrecy & reveal rules

The recommender (`recommendations.user_id`) is the secret. Put every read that could expose it behind **one server-side helper**. Never send it to the client and hide it in the UI.

```ts
/** Can `viewerId` see who recommended the rec behind `assignment`? */
const canSeeRecommender = (viewerId, event, assignment, recommendation, hasReview) => {
  if (recommendation.userId === viewerId) return true;          // it's your own rec
  if (event.recommendersRevealedAt !== null) return true;       // host revealed everyone
  if (assignment.assignedUserId === viewerId && hasReview) return true; // you reviewed yours
  return false;
};
```

| Viewer | Before reveal-all | After reveal-all |
|---|---|---|
| Assignee, no review yet | ❌ Hidden | ✅ Visible |
| Assignee, review posted | ✅ Sees **their own** recommender only | ✅ Visible |
| Other participants | ❌ Hidden | ✅ Visible |
| The recommender | ✅ (it's theirs) | ✅ |

### Review visibility

Reviews follow a stricter rule than recommenders. Before reveal-all, **only the author** can read a review. That includes the person who recommended the media: they wait for the reveal like everyone else.

```ts
/** Can `viewerId` read the review on `assignment`? */
const canSeeReview = (viewerId, event, assignment) => {
  if (assignment.assignedUserId === viewerId) return true;      // your own review
  if (event.recommendersRevealedAt !== null) return true;       // host revealed everyone
  return false;
};
```

| Viewer | Before reveal-all | After reveal-all |
|---|---|---|
| Review author | ✅ | ✅ |
| Recommender of that media | ❌ Hidden | ✅ |
| Other participants | ❌ Hidden | ✅ |

- Before reveal-all, the event page can show **progress without content**, e.g. "3 of 6 reviews in" or a per-member "reviewed ✓" badge. Never show the score, the text, or which media a review is for.
- Reveal-all is the single moment when both recommenders and reviews become visible to the group. Treat it as the event's finale in the UI.

### More rules

- **Before the draw**, a participant sees only their own rec in full. For other members, show only whether they've submitted ("4 of 6 submitted"), never the titles. With small groups, the titles alone make it easy to guess who submitted what.
- **After the draw**, a participant sees their assignment's media (title, metadata, description, reason) without the recommender, unless one of the reveal conditions above is met.
- A per-user reveal is **derived** from whether a review exists, so it needs no column. If review deletion is ever allowed, the recommender is hidden again automatically. Recommendation: allow editing reviews, not deleting them.
- Reveal-all is a host action: `UPDATE events SET recommenders_revealed_at = now()`. It can't be undone in the UI.
- The per-user reveal shows **only that user** their recommender. It doesn't change what anyone else sees.
- **Assignee identity is also secret.** A recommender can't see who drew their rec until reveal-all. Never expose `assignments.assigned_user_id` for a rec to its recommender before then.
- **Profiles:** another user's profile lists only recs and reviews from events where **both** users are `accepted` participants **and** `recommenders_revealed_at` is set. The owner sees all of their own.
- **Revealed rec pages** are readable only by that event's participants. Everyone else gets a 404.

---

## 7. Server actions (overview)

| Action | Who | Event status |
|---|---|---|
| `createEvent` | any user | → open |
| `updateEvent` (title, description, deadlines) | host | open / drawn |
| `searchUsers`, `inviteUser`, `revokeInvite`, `removeMember` | host only | open |
| `regenerateInviteCode` (new random code; the old link stops working; pending invites unaffected) | host only | open |
| `joinByCode`, `respondToInvite`, `leaveEvent` | user | open |
| `upsertRecommendation`, `deleteRecommendation` | accepted member | open |
| `drawNames` (draw / re-draw, with pending-invite confirmation) | host | open, or drawn with 0 reviews |
| `upsertReview` | assignee | drawn / completed |
| `revealAllRecommenders` (also unlocks reviews) | host | drawn / completed |
| `completeEvent` | host | drawn → completed |
| `deleteEvent` | host | any (deletes reviews first) |

Every action validates its input with a Zod schema. Share those schemas with the client forms.

---

## 8. Decisions log

| Question | Decision |
|---|---|
| Is the recommender secret? | Yes. It's revealed to an assignee once they post their review, or to everyone when the host reveals all. |
| When can others read reviews? | Only after the host's reveal-all. Before that, only the author can read a review (§6). |
| Must everyone submit before the draw? | Yes. Every accepted participant must have exactly one rec. |
| Minimum group size | 3 accepted participants |
| Re-draw | Allowed for the host while zero reviews exist |
| Pending invites at draw time | Not blocking. The host must confirm a list of pending invitees, who are then set to `expired` (§5). |
| Reviews after `completed` | Allowed (post and edit) |
| Who can invite? | Host only (user search). Anyone with the invite code can still join. |
| Submission deadline | Informational only. It never triggers an automatic draw. |
| Can recommenders see who drew their rec before the reveal? | No. It stays hidden until reveal-all. |
| Profile visibility for other viewers | Only shared events (both users accepted) that have been revealed |
| Invite code regeneration | Host only, while `open` |
| Usernames | Email local part, with a suffix if taken. Exposing it is accepted. |
| Media metadata APIs | TMDB for movies and shows, IGDB for games, Open Library for books. `other` is manual entry only (§9). |

---

## 9. Media metadata sources

Each media type has one metadata API. Search results fill in the recommendation form, but every field stays editable, and manual entry is always available. A rec entered manually, or edited after autofill, keeps whatever `external_source` / `external_id` it was filled from. Both are null if no search result was used.

| `type` | `external_source` | API | Auth |
|---|---|---|---|
| `movie` | `tmdb` | TMDB v3 | API Read Access Token (Bearer) |
| `show` | `tmdb` | TMDB v3 | API Read Access Token (Bearer) |
| `game` | `igdb` | IGDB v4 | Twitch app Client ID + app access token |
| `book` | `open_library` | Open Library | None (identify the app with a generic `User-Agent`) |
| `other` | null | n/a | Manual entry only |

### Field mapping

| Column | TMDB movie | TMDB show | IGDB game | Open Library book |
|---|---|---|---|---|
| Search | `GET /3/search/movie?query=` | `GET /3/search/tv?query=` | `POST /v4/games` with `search "…"; fields …; limit 10;` | `GET /search.json?q=&fields=key,title,author_name,first_publish_year,cover_i&limit=10` |
| `externalId` | TMDB movie id | TMDB tv id | IGDB game id | Work id from `key` (`/works/OL45883W` → `OL45883W`) |
| `title` | `title` | `name` | `name` | `title` |
| `releaseYear` | year of `release_date` | year of `first_air_date` | year of `first_release_date` (Unix seconds) | `first_publish_year` |
| `creator` | Director, from `/3/movie/{id}/credits` (crew `job === "Director"`) | `created_by[].name` from `/3/tv/{id}`, joined with commas | Developer, from `involved_companies` where `developer = true` → `company.name` | `author_name[0]` |
| `imageUrl` | `https://image.tmdb.org/t/p/w500{poster_path}` | `https://image.tmdb.org/t/p/w500{poster_path}` | `https://images.igdb.com/igdb/image/upload/t_cover_big/{cover.image_id}.jpg` | `https://covers.openlibrary.org/b/id/{cover_i}-L.jpg` |
| `url` | `https://www.themoviedb.org/movie/{id}` | `https://www.themoviedb.org/tv/{id}` | IGDB `url` field | `https://openlibrary.org/works/{id}` |
| `descriptionMd` (prefill) | `overview` | `overview` | `summary` | `description` from `/works/{id}.json` (either a string or `{ value }`) |

- **TMDB ids are only unique within movies or within shows.** A movie and a show can share an id, so `externalId` is always read together with `type`.
- **IGDB search fields:** `name, first_release_date, cover.image_id, summary, url, involved_companies.developer, involved_companies.company.name`.
- **Descriptions are prefilled as plain text.** Users can edit them as markdown afterward.

### Server implementation

- **Two calls:**
  - `GET /api/media/search?type=&q=` returns lightweight results for the combobox (id, title, year, thumbnail).
  - `GET /api/media/details?type=&id=` fetches the full record (creator, description) once a result is picked.
  - Both are route handlers in `src/app/api/media/…`. The logic lives in `src/server/media/` (`tmdb.ts`, `igdb.ts`, `openLibrary.ts`, plus a `searchMedia` / `getMediaDetails` dispatcher keyed by `type`), and every client returns the same normalized shape matching the columns above.
- **Validation and access:** validate params with Zod. Require a signed-in user so the endpoints can't be used as an open proxy.
- **Caching:** search with `fetch(…, { next: { revalidate: 3600 } })`, details with `{ next: { revalidate: 86400 } }`.
- **IGDB auth:**
  - Get an app access token from `POST https://id.twitch.tv/oauth2/token?client_id=…&client_secret=…&grant_type=client_credentials`.
  - Cache it in memory until shortly before `expires_in`, and fetch a new one on a 401.
  - Send `Client-ID` and `Authorization: Bearer <token>` headers.
  - IGDB allows about 4 requests per second, which the client's debounce keeps well under.
- **Open Library:** no key needed, but send a descriptive `User-Agent` (app name + site URL, no personal email), as Open Library asks of API clients.
- **Failure:** if an API is down or rate-limited, return an empty result set with a non-200 status. The UI says "Search unavailable, enter details manually" and the form still works.

### Environment variables (`src/env.js`, server only)

```
TMDB_API_READ_TOKEN
IGDB_CLIENT_ID
IGDB_CLIENT_SECRET
```

### Attribution

- **TMDB:** its terms require attribution. Show the TMDB logo and the notice "This product uses the TMDB API but is not endorsed or certified by TMDB." in the site footer. Rec pages sourced from TMDB link out via `url`.
- **IGDB and Open Library:** link back to the source page via `url` (shown as "View on IGDB" / "View on Open Library").
