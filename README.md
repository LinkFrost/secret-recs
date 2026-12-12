# Secret Recs

Secret Santa, but for recommendations. Everyone in a group submits one movie, show, game or book. Names are drawn in secret, you check out what you got, and you review it out of five stars. Then the host reveals who recommended what.

**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · shadcn/ui · Neon Postgres · Drizzle ORM · Clerk (Google only) · Zod · Nodemailer · Vercel · pnpm

Design docs live in [`docs/`](./docs):

- [`data-model.md`](./docs/data-model.md): schema, draw algorithm, secrecy rules, media APIs
- [`ui-plan.md`](./docs/ui-plan.md): routes, page layouts, theme
- [`coding-standards.md`](./docs/coding-standards.md): conventions to follow

## Setup

```bash
pnpm install
cp .env.example .env
```

Fill in `.env`:

| Variable | Where it comes from |
|---|---|
| `DATABASE_URL` | Neon dashboard, pooled connection string |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` locally, your domain in production |
| `NEXT_PUBLIC_FESTIVE` | `on` (default) or `off`. Turns the festive decorations (lights, snow, confetti, unwrap) on or off site-wide. |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Clerk dashboard. Enable **Google** as the only social connection. |
| `CLERK_WEBHOOK_SIGNING_SECRET` | Clerk dashboard → Webhooks. Endpoint `<app url>/api/webhooks/clerk`, events `user.created`, `user.updated`, `user.deleted` |
| `TMDB_API_READ_TOKEN` | themoviedb.org API settings (movies and shows) |
| `IGDB_CLIENT_ID`, `IGDB_CLIENT_SECRET` | A Twitch developer app (games) |
| `SMTP_*`, `EMAIL_FROM` | Any SMTP provider. Optional: emails are skipped without `SMTP_HOST`. |

The media keys are optional too. Without them, search shows "unavailable" and people enter details by hand. Book search needs no key.

Create the tables, then start the app:

```bash
pnpm db:migrate
pnpm dev
```

For local webhook testing, tunnel your dev server (for example with ngrok) and point the Clerk endpoint at it. Without webhooks the app still works: a user's row is created on first request.

## Scripts

| Command | What it does |
|---|---|
| `pnpm dev` | Start the dev server |
| `pnpm build` | Production build |
| `pnpm check` | ESLint and typecheck |
| `pnpm format:write` | Format with Prettier |
| `pnpm db:generate` | Generate a migration after editing `src/server/db/schema.ts` |
| `pnpm db:migrate` | Apply migrations |
| `pnpm db:studio` | Browse the database |

A change is done when `pnpm check` and `pnpm format:check` pass.

## Deploying

Deploy to Vercel and add the same environment variables. Use the Neon integration for preview-branch databases, and run `pnpm db:migrate` against each database.
