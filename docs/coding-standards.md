# Secret Recs: Coding Standards

These standards are based on the conventions in `pvd-code-coffee`, adapted to this stack (Next.js App Router with server actions instead of tRPC, Tailwind v4, Neon Postgres). **Follow them strictly during implementation.** If something isn't covered here, match the closest existing file.

Related docs: [`data-model.md`](./data-model.md) · [`ui-plan.md`](./ui-plan.md)

> Code samples in `data-model.md` and `ui-plan.md` are heavily commented to explain the design. **Don't copy those comments into source files.** §9 says when a comment belongs in code.

---

## 1. Tooling

### Package manager

**pnpm** only. Pin it in `package.json`'s `"packageManager"` field and commit `pnpm-lock.yaml`. Run the shadcn CLI with `pnpm dlx shadcn@latest`.

### Prettier: `prettier.config.js`

Prettier's defaults (double quotes, semicolons, 2-space indent, 80-column width, trailing commas everywhere) plus the Tailwind plugin, which sorts class names. Don't add other overrides.

```js
/** @type {import('prettier').Config & import('prettier-plugin-tailwindcss').PluginOptions} */
export default {
  plugins: ["prettier-plugin-tailwindcss"],
  tailwindStylesheet: "./src/styles/globals.css",
};
```

`tailwindStylesheet` is required with Tailwind v4 so the plugin can see the custom theme tokens.

### ESLint: `eslint.config.mjs`

These are the same rules as pvd-code-coffee's `.eslintrc.cjs`, written in ESLint flat-config format: current Next.js versions use `eslint .` instead of `next lint`. The rule set is the contract. The file below is what the repo actually uses.

```js
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import drizzle from "eslint-plugin-drizzle";
import tseslint from "typescript-eslint";

export default defineConfig([
  ...nextVitals,
  ...tseslint.configs.recommendedTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: { drizzle },
    rules: {
      "@typescript-eslint/array-type": "off",
      "@typescript-eslint/consistent-type-definitions": "off",
      "@typescript-eslint/consistent-type-imports": [
        "warn",
        { prefer: "type-imports", fixStyle: "inline-type-imports" },
      ],
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
      "@typescript-eslint/require-await": "off",
      "@typescript-eslint/no-misused-promises": [
        "error",
        { checksVoidReturn: { attributes: false } },
      ],
      "drizzle/enforce-delete-with-where": [
        "error",
        { drizzleObjectName: ["db", "tx"] },
      ],
      "drizzle/enforce-update-with-where": [
        "error",
        { drizzleObjectName: ["db", "tx"] },
      ],
    },
  },
  {
    files: ["**/*.{js,mjs,cjs}"],
    extends: [tseslint.configs.disableTypeChecked],
  },
  globalIgnores([
    ".next/**",
    "drizzle/**",
    "next-env.d.ts",
    "src/components/ui/**",
  ]),
]);
```

What these rules mean in practice:
- **Type imports are inline:** `import { type Metadata } from "next"` or `import { cn, type ClassValue } from …`.
- **Unused parameters** must be prefixed with `_`.
- **Async handlers in JSX attributes** (`onClick={async () => …}`) are allowed.
- **Every Drizzle `delete` / `update`** on `db` or `tx` must have a `.where()`.
- `type` and `interface` are both allowed by lint, but this project uses `type` (§5).

### TypeScript: `tsconfig.json`

Use the T3-style strict config:

```json
{
  "compilerOptions": {
    "esModuleInterop": true,
    "skipLibCheck": true,
    "target": "es2022",
    "allowJs": true,
    "resolveJsonModule": true,
    "moduleDetection": "force",
    "isolatedModules": true,
    "verbatimModuleSyntax": true,

    "strict": true,
    "noUncheckedIndexedAccess": true,
    "checkJs": true,

    "lib": ["dom", "dom.iterable", "ES2022"],
    "noEmit": true,
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "jsx": "preserve",
    "plugins": [{ "name": "next" }],
    "incremental": true,

    "baseUrl": ".",
    "paths": { "~/*": ["./src/*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", "**/*.cjs", "**/*.js", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

- **The path alias is `~/`.** Always import from `src` through it. **Never use relative imports that go up a directory** (`../ui/skeleton`). Same-folder `./x` imports are fine.
- **`noUncheckedIndexedAccess` is on,** so `rows[0]` is `T | undefined`. Destructure and handle the undefined case (§7).

### Environment variables

Validate them in `src/env.js` with `@t3-oss/env-nextjs` and Zod. Import `env` from `~/env` and **never read `process.env` directly** anywhere else. `next.config.js` imports `./src/env.js` so the build fails if any are missing.

### `package.json` scripts

```json
{
  "dev": "next dev",
  "build": "next build",
  "start": "next start",
  "preview": "next build && next start",
  "lint": "eslint .",
  "lint:fix": "eslint . --fix",
  "typecheck": "tsc --noEmit",
  "check": "pnpm lint && pnpm typecheck",
  "format:write": "prettier --write \"**/*.{ts,tsx,js,jsx,mdx}\" --cache",
  "format:check": "prettier --check \"**/*.{ts,tsx,js,jsx,mdx}\" --cache",
  "db:generate": "drizzle-kit generate",
  "db:migrate": "drizzle-kit migrate",
  "db:push": "drizzle-kit push",
  "db:studio": "drizzle-kit studio"
}
```

**A change is done when** `pnpm check` and `pnpm format:check` both pass.

---

## 2. Project structure

```
src/
├── app/                          routes only (pages, layouts, route handlers)
│   ├── layout.tsx
│   ├── page.tsx
│   ├── events/[eventId]/…
│   ├── u/[username]/page.tsx
│   └── api/webhooks/route.ts     Clerk webhook
├── components/
│   ├── ui/                       shadcn-generated components
│   ├── layout/                   Header.tsx, Footer.tsx, ModeToggle.tsx
│   ├── loading/                  <Name>_Loading.tsx skeletons
│   ├── markdown/                 MarkdownContent.tsx, MarkdownEditor.tsx
│   ├── events/                   EventCard.tsx, EventStatusBadge.tsx, …
│   ├── recommendations/          DrawCard.tsx, RevealCard.tsx, MediaCover.tsx, …
│   ├── reviews/                  StarRating.tsx, StarRatingInput.tsx, …
│   └── profile/                  EditBioDialog.tsx, …
├── server/                       server-only code
│   ├── db/
│   │   ├── index.ts              drizzle client
│   │   └── schema.ts
│   ├── auth/                     getOrCreateCurrentUser, Clerk sync
│   ├── events/                   queries.ts, actions.ts, helpers per feature
│   ├── recommendations/
│   ├── draw/                     buildAssignments.ts, actions.ts
│   ├── reviews/
│   ├── visibility.ts             canSeeRecommender / canSeeReview / profile filters
│   └── email/                    nodemailer transport + templates
├── utils/                        client-safe shared code
│   ├── tailwindUtils.ts          cn()
│   ├── constants.ts
│   ├── dateUtils.ts
│   ├── eventUtils.ts             zod schemas, labels, formatters for events
│   ├── recommendationUtils.ts
│   ├── reviewUtils.ts
│   └── types.d.ts                global/ambient types only
├── styles/globals.css
├── env.js
└── proxy.ts                      Clerk middleware (called middleware.ts before Next 16)
```

### Rules

- **Routes stay thin.** A `page.tsx` fetches data, checks access and composes components. Reusable markup lives in `src/components/<feature>/`.
- **Feature folders.** Group components by domain (`events/`, `recommendations/`, …), not by kind. Add new folders only for new domains.
- **`components/ui/`** holds shadcn output. Add components with the CLI. Edit them only to add a variant the theme needs, and keep that edit small.
- **Loading skeletons** go in `components/loading/<Name>_Loading.tsx` and are exported as `<Name>_Loading`. `loading.tsx` files and `<Suspense fallback>` use them.
- **`server/` code** starts with `import "server-only";` unless it's a `"use server"` actions file. Within a feature folder:
  - `queries.ts` holds reads used by Server Components.
  - `actions.ts` holds `"use server"` mutations.
  - Shared helpers sit beside them, in camelCase files.
- **`utils/` must be safe to import from client components:** no DB, no secrets. Zod schemas shared between forms and server actions live here, in `<feature>Utils.ts`.
- **shadcn `components.json`** sets `"utils": "~/utils/tailwindUtils"` so `cn` is imported from `~/utils/tailwindUtils`.

---

## 3. Naming

| Thing | Convention | Example |
|---|---|---|
| Component files | PascalCase | `EventCard.tsx` |
| Loading components | `<Name>_Loading.tsx` / `<Name>_Loading` | `EventCard_Loading` |
| Non-component TS files | camelCase | `buildAssignments.ts`, `dateUtils.ts` |
| Utility modules | `<domain>Utils.ts` | `eventUtils.ts` |
| shadcn files | kebab-case (CLI output, don't rename) | `dropdown-menu.tsx` |
| Route folders | lowercase, `[param]` in camelCase | `events/[eventId]/recs/[recId]` |
| Components, types | PascalCase | `DrawCard`, `EventStatus` |
| Functions, variables | camelCase | `getEventForViewer` |
| Booleans | `is` / `has` / `can` prefix | `isHost`, `hasReview`, `canManage` |
| Event handlers | `handle<Event>`, props `on<Event>` | `handleSubmit`, `onAccept` |
| Scalar config constants | UPPER_SNAKE_CASE | `MIN_PARTICIPANTS = 3`, `VISIBLE_AVATARS = 5` |
| Data/lookup constants | camelCase | `mediaTypeIcons`, `statusLabels` |
| Zod schemas | `<thing>Schema`; input fragments `<thing>Input` | `recommendationSchema`, `eventInput` |
| Server actions | verb + noun | `createEvent`, `drawNames`, `upsertReview` |
| Query helpers | `get` / `list` / `require` + noun | `getEvent`, `listMyEvents`, `requireHost` |

`require*` helpers either return the value or throw / call `notFound()`.

---

## 4. File layout & spacing

Readable vertical spacing is a core rule: **blank lines between logical blocks, never over-condensed code.**

### File order

1. `"use client"` / `"use server"` / `import "server-only"` directive, then a blank line
2. Imports
3. Blank line
4. Module-level types, constants and small private helpers or sub-components
5. Blank line
6. The main export(s)

### Imports

- **Grouping:** external packages first, then a blank line, then `~/` imports.
- **Within a group,** don't fuss over order.
- **Multi-specifier imports** wrap one per line, as Prettier does once a line is too long.
- **Inline `type`** for type-only specifiers.

```ts
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PencilIcon } from "lucide-react";

import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog";
import { updateBio } from "~/server/users/actions";
import { type Bio } from "~/utils/userUtils";
```

### Inside functions and components

Leave a blank line between each kind of block:
- hooks (router, auth, params)
- state
- derived values
- mutations or transitions
- handlers
- `return`

Related one-liners in the same block stay together.

```tsx
export const EditBioDialog = ({ bio }: { bio: string | null }) => {
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (values: BioValues) => {
    startTransition(async () => {
      await updateBio(values);

      setOpen(false);
      router.refresh();
    });
  };

  return (…);
};
```

### JSX

- **Separate sibling elements with a blank line,** headings from content and section from section. That applies even to one-liners.

  ```tsx
  <CardHeader>
    <CardTitle className="font-display text-2xl">{event.title}</CardTitle>

    <CardDescription>Hosted by {host.firstName}</CardDescription>
  </CardHeader>

  <CardContent className="space-y-3">
    <p className="text-sm text-muted-foreground">{summary}</p>
  </CardContent>
  ```

- **Keep tight (no blank line):**
  - an icon and its label text inside a button or link;
  - an element and its `sr-only` label;
  - runs of identical placeholder lines (e.g. stacked `Skeleton` rows).

  ```tsx
  <Button asChild>
    <Link href="/events/new">
      <PlusIcon className="size-4" />
      Create event
    </Link>
  </Button>
  ```

- **Conditionals:** use `&&` for optional blocks. Use a ternary chain for mutually exclusive states (error / empty / list), formatted by Prettier.
- **Lists:** `.map` with a stable `key` (a DB id, never the array index).
- **Text in JSX** escapes apostrophes with `&apos;` (`react/no-unescaped-entities`).

### Early returns

- **Guard clauses** go first. A single-statement guard can omit braces when it fits on one line. Use braces whenever the body wraps.

  ```ts
  if (!event) notFound();

  if (ids.length === 0) return [];

  if (member?.role !== "host") {
    throw new Error("Only the host can manage this event.");
  }
  ```

- **Leave a blank line after a guard block** before the main logic.

---

## 5. TypeScript

- **Use as few type declarations as possible.** Let inference work. Don't create local types or interfaces that mirror DB rows or function results.
- **Derive types when you need them:**
  - from Drizzle: `typeof events.$inferSelect`;
  - from a function: `Awaited<ReturnType<typeof getEventForViewer>>`;
  - from Zod: `z.infer<typeof recommendationSchema>`.
- **`type`, not `interface`.** Reserve `interface` for global augmentation in `types.d.ts`, e.g. Clerk's `CustomJwtSessionClaims`.
- **Props:**
  - Inline for 1–3 simple props: `({ font }: { font: string })`.
  - Otherwise a `type <Component>Props = {…}` declared just above the component.
- **Literal unions** come from `as const` arrays or Drizzle enums, never duplicated by hand:

  ```ts
  export const mediaTypes = mediaType.enumValues;
  export type MediaType = (typeof mediaTypes)[number];
  ```

- **No `any`.** Use `unknown` plus narrowing. Avoid `as` casts except at trusted boundaries, e.g. parsed JSON right after validating it.
- **No non-null `!`** except where an invariant is proven right there (e.g. modulo indexing in `buildAssignments`).
- **Use `??`** for defaults, not `||`, unless falsy-coalescing is intended.

---

## 6. React & Next.js

### Function style

- **Arrow functions** for everything except pages and layouts: components, helpers, handlers, callbacks, server helpers.

  ```tsx
  export const EventCard = ({ event }: EventCardProps) => { … };
  const formatScore = (score: number) => `${score / 2} / 5`;
  ```

- **`function` declarations** for route entry points in `src/app/**`: `page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`, `generateMetadata`, and route handlers (`export async function POST`).

  ```tsx
  export default async function EventPage(props: {
    params: Promise<{ eventId: string }>;
  }) { … }
  ```

### Exports

- **Components and helpers** use named exports (`export const DrawCard`).
- **Default exports** only where Next requires them (pages, layouts, special files) and for config files.
- **One main component per file.** Small private sub-components used only by that file can sit above it, unexported, like `NavLink` in pvd's `TopNav`.

### Server vs client

- **Default to Server Components.** Add `"use client"` only to the smallest component that needs state, effects, event handlers or browser APIs. Keep it as a leaf.
- **Pages fetch in parallel** with `Promise.all`:

  ```ts
  const [user, event] = await Promise.all([getOrCreateCurrentUser(), getEvent(eventId)]);
  ```

- **Dynamic params** are awaited: `const { eventId } = await props.params;`.
- **Missing or forbidden resources** call `notFound()` (see the secrecy rules in `data-model.md` §6). Don't render inline "not found" text.
- **Metadata:**
  - The root layout sets `title: { default: "Secret Recs", template: "%s | Secret Recs" }`.
  - Static pages export `metadata`.
  - Dynamic pages use `generateMetadata`.
- **Images** use `next/image`, with remote hosts listed in `images.remotePatterns`.
- **Links** use `next/link`. External links get `target="_blank" rel="noopener noreferrer"`.

### Next.js 16 and Clerk 7 notes

This repo uses versions newer than most examples online. Check `node_modules/next/dist/docs/` before relying on memory.

- **Cache Components is off.** `next.config.ts` leaves `cacheComponents` and `partialPrefetching` unset on purpose: every page here depends on the signed-in user, so everything is dynamic. Don't reintroduce `"use cache"` without revisiting this.
- **Typed route props:** pages use the global `PageProps<"/events/[eventId]">` and layouts use `LayoutProps<"/">`. Run `pnpm exec next typegen` (with `SKIP_ENV_VALIDATION=1` if no `.env` exists) to regenerate them.
- **Clerk 7:** `<SignedIn>` and `<SignedOut>` no longer exist. Use `<Show when="signed-in">`, or check `getCurrentUser()` in a Server Component. The Clerk webhook secret env var is `CLERK_WEBHOOK_SIGNING_SECRET`.
- **`revalidateTag` needs a second argument** in Next 16. This repo only uses `revalidatePath`.

### Forms & mutations

- **Forms** use shadcn `Field` components with `react-hook-form` and `zodResolver(schema)`. The schema is imported from `~/utils/<feature>Utils.ts`.
- **Submitting** calls a server action. The action **parses its input with the same Zod schema** and never trusts the client.
- **After a mutation:** the action calls `revalidatePath` / `revalidateTag`, or the client calls `router.refresh()`. Then show a Sonner toast.
- **Submit buttons** are disabled while pending, show a `Spinner`, and change their label: "Save changes" becomes "Saving…".
- **Errors** appear as `<p role="alert" className="text-sm text-destructive">` or a toast. Never fail silently.

### Accessibility

- **Icon-only buttons and links** get a `<span className="sr-only">` label or an `aria-label`.
- **Icons in buttons** use `className="size-4"`.
- **Every input has a label.** shadcn `Field` / `FieldLabel` handles this.

---

## 7. Server code

### Drizzle

- **Single-row reads destructure:**

  ```ts
  const [event] = await db.select().from(events).where(eq(events.id, eventId));

  if (!event) notFound();
  ```

- **Select only the columns the page needs** with a fields object. Reuse field objects within a module.

  ```ts
  const memberFields = {
    id: users.id,
    username: users.username,
    firstName: users.firstName,
    imageUrl: users.imageUrl,
  };
  ```

- **Repeated `where` / join conditions** become small exported helpers (`memberWhere(eventId, userId)`).
- **Multi-step writes** run in `db.transaction(async (tx) => …)`. Lock the event row first when the draw rules require it. Helpers take a `tx` parameter so they work both inside and outside transactions:

  ```ts
  type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
  type Queryable = typeof db | Transaction;
  ```

- **Every `delete` / `update`** has a `.where()` (enforced by lint).
- **Schema naming** follows `data-model.md`: camelCase keys mapped to snake_case columns through `casing: "snake_case"`, with plain table names (`users`, `events`).

### Server actions

- **Order within an action:** authenticate (`getOrCreateCurrentUser()`), parse input with Zod, check authorization and phase, mutate, revalidate, return.
- **Guards:** use `require*` helpers for host, membership and phase checks, so actions read top to bottom with no nesting.
- **Errors:** wrap the body in `runAction` (`~/server/actionUtils`) and return an `ActionResult` (`{ ok: true, data } | { ok: false, error }`). Expected failures throw `UserError("Only the host can draw names.")`, which `runAction` turns into `{ ok: false, error }`. This is not optional: Next strips the message from any error thrown out of a server action in production. Anything that isn't a `UserError` is logged with `console.error` and returned as a generic message. Clients check `result.ok` and show `result.error` in a toast.
- **Keep `"use server"` files thin.** Auth, input parsing, emails and revalidation live in the action. Transactions and business rules live in plain server modules the action calls (e.g. `server/draw/runDraw.ts`), so they can be run without a request context.
- **Locking:** actions that change membership, recs or reviews run inside `withEventLock(eventId, "share", …)`. The draw uses `"update"`. This is what stops a submission or review from interleaving with a draw.
- **Secret fields** (`recommendations.userId`, `assignments.assignedUserId`) are never returned to the client unless a `visibility.ts` check allows it.

### Route handlers

Use them only for things that can't be server actions: the Clerk webhook and the media search/details endpoints (`/api/media/…`, see `data-model.md` §9). Wrap the body in `try/catch`, return an explicit `Response` with a status, and log with `console.error`.

---

## 8. Styling

- **Tailwind utilities only.** No CSS modules and no inline `style`, except values that can't be expressed as classes.
- **Colors come from theme tokens** (`bg-primary`, `text-muted-foreground`, `bg-festive`, `text-gold`). **Never use raw palette colors** like `text-neutral-600` or `bg-red-500`, so light and dark themes both work.
- **Conditional or merged classes** use `cn()` from `~/utils/tailwindUtils`, never string concatenation.
- **Page width** comes from the `page-container` utility (`ui-plan.md` §3). Don't hand-roll `max-w-*` / `mx-auto` per page.
- **Responsive layout is mobile-first:** base styles, then `sm:`, `md:` and `lg:` overrides.
- **Spacing:** use `gap-*` / `space-y-*` on parents rather than margins on children.
- **Class order** is handled by the Prettier Tailwind plugin. Don't hand-sort.

---

## 9. Comments

The default is **no comments**. Names and small functions should explain the code.

**Add a comment only when it explains *why*,** in cases the code can't make obvious:
- a concurrency or locking decision ("Lock the event row so a re-draw can't interleave with a review insert.");
- a security or secrecy constraint ("Never select recommender here, because it's returned to assignees.");
- a workaround for a library or platform quirk;
- a short JSDoc on an exported utility whose contract isn't obvious from its signature.

**Never:**
- comments that restate the code (`// set loading to true`);
- **commented-out code.** Delete it; git has history;
- section-divider banners in source files;
- TODOs without an issue link;
- `eslint-disable` without a short reason on the same line.

---

## 10. Pre-commit checklist

- [ ] `pnpm check` passes (lint + typecheck)
- [ ] `pnpm format:check` passes
- [ ] No relative `../` imports. `~/` is used.
- [ ] Arrow functions everywhere except route entry points
- [ ] Blank lines between logical blocks and between JSX siblings
- [ ] No new comments except "why" comments, and no commented-out code
- [ ] No redundant local types. Types are inferred or derived.
- [ ] shadcn components used wherever one exists
- [ ] Only theme color tokens, no raw palette colors
- [ ] Server actions validate input with Zod and check auth, role and phase
- [ ] No secret fields (recommender, assignee, unrevealed reviews) reach the client without a `visibility.ts` check
