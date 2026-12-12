# Secret Recs: UI Plan & Theme

UI reference for implementation. It covers routes, page layouts, components, the theme, and responsive rules. Read it alongside [`data-model.md`](./data-model.md), which defines the secrecy and visibility rules every page must follow.

**Conventions**
- **Package manager:** pnpm. Use `pnpm dlx shadcn@latest …` for the shadcn CLI.
- **Components:** use **shadcn/ui wherever a component exists**. Build custom components only where shadcn has none (listed in §12), and compose them from shadcn primitives and the theme tokens.
- **Icons:** `lucide-react`, shadcn's default.
- **Toasts:** shadcn `sonner`.
- **Forms:** shadcn `Field` components + `react-hook-form` + `zodResolver`, submitting to server actions. The Zod schemas are shared with the server.

---

## 1. Route map

| Route | Page | Access |
|---|---|---|
| `/` | Landing. Hero for signed-out visitors; hero + invites + event grid for signed-in users | Public |
| `/join/[inviteCode]` | Event preview + "Join event" | Public preview; sign-in required to join |
| `/events/new` | Create event | Signed in |
| `/events/[eventId]` | Event page with tabs (`?tab=overview \| draw \| reveal`) | Accepted participants |
| `/events/[eventId]/recommend` | Submit or edit your recommendation (open phase only) | Accepted participants |
| `/events/[eventId]/recs/[recId]` | Recommendation detail + review | See §6.4 |
| `/events/[eventId]/review` | Write or edit your review of your draw | The assignee |
| `/events/[eventId]/manage` | Manage event: details, participants, phase | Host only |
| `/u/[username]` | Profile | Signed in |

- **Sign-in and sign-up:** in-app pages at `/sign-in/[[...sign-in]]` and `/sign-up/[[...sign-up]]` that render Clerk's `<SignIn />` and `<SignUp />` (path routing), styled with `@clerk/themes`'s shadcn theme plus our CSS variables. They are in-app, not a modal or Clerk's hosted Account Portal, so Google returns to `/sign-in/sso-callback` on our own domain. That is required on `*.vercel.app`, where the portal's `accounts.` subdomain can't exist. `SignInTrigger` sends people there with a `redirect_url`.
- **Access control:** `src/proxy.ts` only runs Clerk's middleware so `auth()` works. Protection lives where data is read: pages call `requirePageUser()` (signed-out visitors are sent to `/`, which has the sign-in button), and route handlers and server actions check the user themselves. Sign-in buttons use `SignInTrigger`, which tells the user when Clerk isn't ready instead of doing nothing.
- **Pending invites** have no page of their own. They appear on the landing page (§4.2).

---

## 2. Theme

The palette is a holiday one: **evergreen** primary, **cranberry** festive accent, **gold** for stars and highlights, and a **warm cream** background. The colors are deliberately saturated (vivid evergreen, crimson cranberry, bright gold) rather than muted or pastel. Dark mode uses a deep pine-night palette with glowing greens and pinks. Everything is defined as shadcn CSS variables, so every shadcn component picks it up without overrides.

### Palette

| Token | Role | Light | Dark |
|---|---|---|---|
| `background` | Page | warm cream | pine night |
| `primary` | Main buttons, links, active tab | evergreen | bright evergreen |
| `festive` *(custom)* | Holiday accent: "Drawn" status, highlights, decorative touches | crimson cranberry | bright raspberry |
| `gold` *(custom)* | Star ratings, "Revealed" status, celebration moments | gold | gold |
| `secondary` | Secondary buttons, "Open" status | mint | deep pine |
| `accent` | Hover backgrounds (shadcn uses this for menus and ghost buttons) | pink tint | deep crimson |
| `destructive` | Delete, remove, irreversible actions | red | red |

Keep cranberry (`festive`, hue 12, crimson) and `destructive` (hue 30, orange-red) visually distinct. Cranberry is a celebration color, not a warning color. Every text/background pair in the theme passes WCAG AA (4.5:1) in both modes.

### `src/styles/globals.css`

`shadcn init` generates this file. Replace its color values with the ones below and keep any sidebar variables it adds (unused). Tailwind v4 has no `tailwind.config.js`; the theme lives in CSS.

```css
@import "tailwindcss";
@import "tw-animate-css";
@plugin "@tailwindcss/typography"; /* prose styles for rendered markdown */

@custom-variant dark (&:is(.dark *));

:root {
  --radius: 0.75rem;

  --background: oklch(0.985 0.025 92);
  --foreground: oklch(0.2 0.05 158);
  --card: oklch(0.998 0.012 92);
  --card-foreground: oklch(0.2 0.05 158);
  --popover: oklch(0.998 0.012 92);
  --popover-foreground: oklch(0.2 0.05 158);

  --primary: oklch(0.5 0.17 153);
  --primary-foreground: oklch(0.99 0.015 92);
  --secondary: oklch(0.92 0.09 150);
  --secondary-foreground: oklch(0.3 0.1 153);
  --muted: oklch(0.955 0.035 92);
  --muted-foreground: oklch(0.48 0.06 155);
  --accent: oklch(0.93 0.07 12);
  --accent-foreground: oklch(0.42 0.2 12);
  --destructive: oklch(0.57 0.23 30);

  --border: oklch(0.87 0.05 92);
  --input: oklch(0.87 0.05 92);
  --ring: oklch(0.6 0.19 153);

  --festive: oklch(0.55 0.24 12);
  --festive-foreground: oklch(0.99 0.015 92);
  --gold: oklch(0.86 0.18 90);
  --gold-foreground: oklch(0.28 0.07 70);

  --chart-1: oklch(0.5 0.17 153);
  --chart-2: oklch(0.55 0.24 12);
  --chart-3: oklch(0.86 0.18 90);
  --chart-4: oklch(0.62 0.17 235);
  --chart-5: oklch(0.6 0.2 305);
}

.dark {
  --background: oklch(0.17 0.05 165);
  --foreground: oklch(0.96 0.025 92);
  --card: oklch(0.22 0.06 165);
  --card-foreground: oklch(0.96 0.025 92);
  --popover: oklch(0.22 0.06 165);
  --popover-foreground: oklch(0.96 0.025 92);

  --primary: oklch(0.76 0.2 150);
  --primary-foreground: oklch(0.17 0.05 165);
  --secondary: oklch(0.3 0.09 160);
  --secondary-foreground: oklch(0.93 0.06 150);
  --muted: oklch(0.27 0.055 165);
  --muted-foreground: oklch(0.74 0.07 155);
  --accent: oklch(0.34 0.12 12);
  --accent-foreground: oklch(0.9 0.08 12);
  --destructive: oklch(0.68 0.21 28);

  --border: oklch(1 0 0 / 14%);
  --input: oklch(1 0 0 / 17%);
  --ring: oklch(0.7 0.19 150);

  --festive: oklch(0.68 0.23 12);
  --festive-foreground: oklch(0.17 0.05 165);
  --gold: oklch(0.87 0.18 92);
  --gold-foreground: oklch(0.25 0.06 70);
}

@theme inline {
  --font-sans: var(--font-geist-sans);
  --font-mono: var(--font-geist-mono);
  --font-display: var(--font-fraunces);          /* logo + page titles */

  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) + 4px);

  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);
  --color-festive: var(--festive);
  --color-festive-foreground: var(--festive-foreground);
  --color-gold: var(--gold);
  --color-gold-foreground: var(--gold-foreground);
  --color-chart-1: var(--chart-1);
  --color-chart-2: var(--chart-2);
  --color-chart-3: var(--chart-3);
  --color-chart-4: var(--chart-4);
  --color-chart-5: var(--chart-5);
}

@layer base {
  * { @apply border-border outline-ring/50; }
  body { @apply bg-background text-foreground antialiased; }
  h1, h2, h3 { @apply font-display tracking-tight; }
}

/* Centered, padded content column used by header, main and footer */
@utility page-container {
  @apply mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8;
}
```

This gives utilities like `bg-festive`, `text-gold`, `font-display` and `page-container`. Check text/background contrast pairs against WCAG AA once the app renders.

### Fonts

Load both through `next/font` in the root layout:
- **Geist Sans / Geist Mono** (`--font-geist-sans`, `--font-geist-mono`) for body and UI. These are `create-next-app`'s defaults.
- **Fraunces** (`--font-fraunces`, from Google Fonts) for the logo and page titles. It's a warm serif that feels festive without being novelty.

### Dark mode

Use `next-themes` (`attribute="class"`) with shadcn's standard mode toggle (`DropdownMenu`: Light / Dark / System) in the header.

### Semantic mappings

| Thing | Style |
|---|---|
| Status `open` | `Badge variant="secondary"`: "Open for recs" |
| Status `drawn` | `Badge` with `bg-festive text-festive-foreground`: "Names drawn" |
| Status `completed` | `Badge variant="outline"`: "Completed" |
| Recommenders revealed | Additional `Badge` with `bg-gold text-gold-foreground`: "Revealed" |
| Invite `invited` / `declined` / `expired` | `outline` / `muted` / `muted` with strikethrough name |
| Star ratings | Filled stars `text-gold`, empty stars `text-muted-foreground/40` |
| Host marker | `Badge variant="outline"` with lucide `Crown` |

Media types each get a lucide icon, used on cards, badges and image fallbacks:

| Type | Icon |
|---|---|
| movie | `Clapperboard` |
| show | `Tv` |
| game | `Gamepad2` |
| book | `BookOpen` |
| other | `Sparkles` |

---

## 2b. Festive layer

A set of seasonal decorations that sit on top of the normal UI and can be switched off without touching any page.

| Piece | Where | Notes |
|---|---|---|
| String of lights | Hangs from the header (`FestiveLights`) | Pure CSS, twinkles, 4 colors |
| Snowfall | Fixed overlay (`Snowfall`) | 32 CSS flakes, no JS, hidden for reduced-motion |
| Wrapping-paper pattern + candy-cane stripe | Footer, hero | Low-opacity diagonal stripes |
| Gift-tag event cards | Landing page grid (`GiftTag`, `EventCard`) | Clipped top corners, punched hole with twine loop, dashed stitched border, "From: host" line in the tag font. Tilts on hover. |
| Unwrap moment | "Your Draw" tab (`UnwrapGift`) | The assigned rec starts inside a wrapped box. Clicking lifts the lid with confetti. Remembered per recommendation in `localStorage`, and skipped once a review exists or for reduced-motion users. Presentational only. |
| Confetti | Unwrap, and when your recommender is revealed after your first review | `Confetti`, seeded and pure |
| Hero | Landing page | Left-aligned headline, fanned stack of wrapped "mystery" gifts, ribbon-connected steps |
| Tag font | *Mountains of Christmas* (`font-tag`) | Only for small labels: "From:", "Tap to unwrap", the hero eyebrow |

**The switch**
- **Site-wide:** `NEXT_PUBLIC_FESTIVE=off` turns every decoration off and hides the toggle. Default is `on`.
- **Per visitor:** a snowflake button in the header toggles `html[data-festive]` and remembers the choice in `localStorage`. A tiny inline script applies it before paint, so there's no flash.
- All decoration CSS is gated by the `festive:` Tailwind variant (`html[data-festive="on"]`), so the switch is one attribute.
- Statuses, tab names and all state wording are unchanged.

---

## 3. App shell (root layout)

```
┌──────────────────────────────────────────────────────────────┐
│ [🎁 Secret Recs]                [+ Create event] [◐] [Avatar▾]│  header (sticky)
├──────────────────────────────────────────────────────────────┤
│        ┌──────────────── page-container ────────────────┐    │
│        │                                                 │    │
│        │                   page content                  │    │  main (flex-1)
│        │                                                 │    │
│        └─────────────────────────────────────────────────┘    │
├──────────────────────────────────────────────────────────────┤
│  Secret Recs · Made for the holidays           How it works  │  footer
└──────────────────────────────────────────────────────────────┘
```

- **Body:** `min-h-dvh flex flex-col`. `main` is `flex-1 page-container py-8 md:py-12`.
- **Width:** content is capped at `max-w-6xl` (1152px) and centered, with side padding of 16 / 24 / 32px at the `base` / `sm` / `lg` breakpoints. It never stretches edge to edge. Header and footer *backgrounds* span the full width, but their content sits inside `page-container`.

### Header
- `sticky top-0 z-40 border-b bg-background/80 backdrop-blur`, about 64px tall.
- **Left:** logo, a lucide `Gift` in `text-festive` + "Secret Recs" in `font-display`, linking to `/`.
- **Right, signed out:** mode toggle + `Button` "Sign in", which goes to `/sign-in`. Sign-up uses the same Google flow, so one button is enough.
- **Right, signed in:**
  - `Button` "Create event" (lucide `Plus`). Below `sm` it becomes an icon-only button with an `aria-label`.
  - Mode toggle.
  - Account menu: shadcn `DropdownMenu` triggered by an `Avatar`. It holds the name and @username as a label, then "Profile" (`/u/[username]`), "My events" (`/`), a `DropdownMenuSeparator`, and "Sign out" (Clerk `signOut()`). It's built from shadcn rather than Clerk's `UserButton` to stay consistent.
- No hamburger menu is needed. The header has few enough items to fit at 320px wide.

### Footer
- `border-t py-6 text-sm text-muted-foreground`, inside `page-container`.
- **Left:** "Secret Recs · Made for the holidays 🎄".
- **Right:** links ("How it works" anchor on the landing page, GitHub).
- **Data attribution row** below that: the TMDB logo + "This product uses the TMDB API but is not endorsed or certified by TMDB.", plus "Game data from IGDB · Book data from Open Library". TMDB requires this; see `data-model.md` §9.
- On mobile, stack it vertically and center it.

### Global states
- **Every route segment** gets a `loading.tsx` built from `Skeleton`s matching the page layout, an `error.tsx` (shadcn `Alert` + retry `Button`), and a `not-found.tsx` (shadcn `Empty`).
- **Sonner** `<Toaster />` sits in the root layout.

---

## 4. Landing page `/`

### 4.1 Signed out

```
            🎁
        Secret Recs                       ← font-display, text-5xl md:text-7xl
  Secret Santa, but for recommendations.
       [ Create an event ]  [ How it works ↓ ]

 ┌─────────────┐ ┌─────────────┐ ┌─────────────┐
 │ 1. Submit   │ │ 2. Draw     │ │ 3. Review   │   ← "How it works", Cards
 │ Everyone    │ │ Names are   │ │ Watch, play │
 │ adds a rec  │ │ drawn       │ │ or read it, │
 │             │ │ secretly    │ │ then rate ★ │
 └─────────────┘ └─────────────┘ └─────────────┘
```

- **Hero:** centered with a subtle festive background, e.g. a soft radial gradient from `festive/10` and `primary/10`. Optionally add a faint CSS or SVG snowflake pattern at low opacity.
- **"Create an event":** goes to `/sign-in?redirect_url=/events/new`, then returns to `/events/new`.
- **How-it-works cards:** `grid gap-4 md:grid-cols-3`.

### 4.2 Signed in

```
 Secret Recs                                    [ + Create event ]   ← compact hero row
 Secret Santa, but for recommendations.

 ┌ Pending invites ──────────────────────────────────────────────┐   ← only if any
 │ (Avatar) Priya invited you to "Family Movie Swap"  [Decline][Accept] │
 └───────────────────────────────────────────────────────────────┘

 Your events
 ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
 │ Family Movie │ │ Book Club 26 │ │ Game Night   │
 │ Swap   👑Host│ │ [Names drawn]│ │ [Completed]  │
 │ [Open]       │ │              │ │ [Revealed]   │
 │ 4/6 recs in  │ │ Your draw is │ │ You rated    │
 │ Due Dec 20   │ │ ready →      │ │ ★★★★½        │
 │ (◯◯◯◯ +2)    │ │ (◯◯◯◯◯)      │ │ (◯◯◯)        │
 └──────────────┘ └──────────────┘ └──────────────┘
```

- **Pending invites:** a `Card` containing a list of shadcn `Item`s. Each has the inviter's avatar, text, and `Button`s for Decline (`outline`) and Accept (`default`). Accepting shows a toast and moves the event into the grid.
- **Event grid:** `grid gap-4 sm:grid-cols-2 lg:grid-cols-3`. It shows events where the user is an accepted member, which includes events they host.
- **EventCard:** a shadcn `Card` that links to `/events/[id]` with a hover ring.
  - **Header:** title, status `Badge`(s), and a Host badge if the user is the host.
  - **Body:** a one-line phase hint that depends on the event's state:

    | State | Hint |
    |---|---|
    | open, user hasn't submitted | "Submit your rec · due Dec 20" |
    | open, user has submitted | "4 of 6 recs in" |
    | drawn, not reviewed | "Your draw is ready →" (never shows the title on the card) |
    | reviewed | "You rated ★★★★½" |

  - **Footer:** an avatar stack of members (max 5, then "+N").
- **Sort order:** events where the user has something to do (needs a rec, needs a review) come first, then everything else by most recent activity.
- **No events:** shadcn `Empty` with the `Gift` icon: "No events yet". Primary action "Create an event". Secondary text: "Got an invite link? Open it to join."

---

## 5. Create event `/events/new`

A single centered `Card` (`max-w-2xl mx-auto`) containing a form:

| Field | Component |
|---|---|
| Title * | `Input` |
| Description (markdown) | `MarkdownEditor` (§12) |
| Submission deadline (informational) | `Popover` + `Calendar` date picker |
| Review deadline (informational) | `Popover` + `Calendar` date picker |

- **Buttons:** "Cancel" (`ghost`, back) and "Create event".
- **On success:** redirect to `/events/[id]/manage?section=participants`, with a toast reading "Event created! Invite people to get started."

---

## 6. Event page `/events/[eventId]`

### 6.1 Page header (above the tabs)

```
 Home › Family Movie Swap                                   ← Breadcrumb
 Family Movie Swap        [Names drawn] [Revealed]          [⚙ Manage]  ← host only
 Hosted by (◯) Priya · 6 participants
```

### 6.2 Tabs

- **Component:** shadcn `Tabs`, synced to `?tab=` (`overview` default) so tabs can be linked and refreshes keep the current tab. Each tab's data loads server-side.
- **Tab list:** `TabsList`, full width on mobile, scrolling horizontally if needed.
- **The Reveal tab** is only rendered once `events.recommenders_revealed_at` is set. A `?tab=reveal` link opened before then falls back to Overview.

#### Tab: Overview

Two-column layout on `lg` (`grid lg:grid-cols-3 gap-6`): main content takes 2 columns, the sidebar 1. On smaller screens they stack.

**Main column**
- **Description:** rendered markdown (`prose dark:prose-invert`). If there's no description, show muted text "No description".
- **"Your recommendation" card:**
  - **open, not submitted:** call to action "You haven't submitted a rec yet" + `Button` "Submit your rec" → `/recommend`.
  - **open, submitted:** compact `MediaSummary` of your rec + `Button` "Edit" → `/recommend`.
  - **after the draw:** your rec, read-only, with "Locked" in muted text. Don't show who drew it until the reveal (§15).

**Sidebar**
- **"Status" card:** a phase stepper (Open → Drawn → Completed) built from `Badge`s or small styled steps, current phase highlighted. Shows deadlines with lucide `CalendarClock`.
- **"Progress" card:**
  - **open:** "Recs submitted 4/6" + `Progress`.
  - **drawn / completed:** "Reviews in 3/6" + `Progress`. Counts only, no content.
- **"Participants" card:** list of `Item`s with avatar, name and Host badge, plus a ✓ when that person has submitted (open phase) or reviewed (after the draw). Pending invitees are visible to everyone and labeled "Invited".

#### Tab: Your Draw

| Phase | Content |
|---|---|
| open | `Empty` (lucide `Hourglass`): "Names haven't been drawn yet." Shows the count of recs still missing, e.g. "Waiting on 2 more recs." |
| drawn / completed, no review | `DrawCard` (below), call to action "Write your review" |
| reviewed | `DrawCard` with your score and the **recommender revealed** ("Recommended by (◯) Sam") |

**`DrawCard`:** a large `Card`.
- **Mobile:** cover image on top, info below. **sm and up:** image on the left, info on the right.
- **Info:** title, type badge, year, creator, and the first lines of the recommendation reason.
- **Recommender line:** "Recommended by 🤫 *Secret*" (with lucide `EyeOff`), or the revealed name with an avatar.
- **Buttons:** "View full recommendation" → `/events/[id]/recs/[recId]`, and "Write review" or "Edit review" → `/events/[id]/review`.

#### Tab: Reveal *(only after reveal-all)*

```
 ┌───────────────────┐ ┌───────────────────┐ ┌───────────────────┐
 │ [cover]           │ │ [cover]           │ │ [cover]           │
 │ Dune: Part Two    │ │ Outer Wilds       │ │ Piranesi          │
 │ 🎬 Movie · 2024   │ │ 🎮 Game · 2019    │ │ 📖 Book · 2020    │
 │ (◯) Sam → (◯) Ari │ │ (◯) Ari → (◯) Bea │ │ (◯) Bea → (◯) Sam │
 │ ★★★★½             │ │ ★★★★★             │ │ Not reviewed yet  │
 └───────────────────┘ └───────────────────┘ └───────────────────┘
```

- **Layout:** `grid gap-4 sm:grid-cols-2 lg:grid-cols-3` of `RevealCard`s, one per recommendation.
- **Each card shows:** cover, title, type, year, "recommender → drawer" avatars with names, and the drawer's star score, or "Not reviewed yet" in muted text.
- **Click:** the whole card links to the recommendation detail page.
- **Optional toggle:** a shadcn `ToggleGroup` above the grid switches between grid and **chain view**. Chain view shows the draw cycle in order (Sam → Ari → Bea → Sam), which works because the draw is a single chain.

### 6.3 Recommendation detail `/events/[eventId]/recs/[recId]`

```
 Home › Family Movie Swap › Dune: Part Two
 ┌──────────┐  Dune: Part Two                    🎬 Movie
 │          │  2024 · Denis Villeneuve · [View on TMDB ↗]
 │  cover   │
 │  (sticky │  Why it was recommended
 │  on lg)  │  "You loved the first one and this is even better…"
 │          │
 └──────────┘  About
               (markdown description)

               Recommended by (◯) Sam            ← or "🤫 Secret"
               ───────────────────────────────
               Review by (◯) Ari   ★★★★½   Dec 28
               (markdown review)                 ← or locked state / CTA
               [ Edit review ]                    ← assignee only
```

- **Layout:** `grid lg:grid-cols-[280px_1fr] gap-8`. On `lg` the cover column is sticky; on smaller screens the cover sits above the content at a limited width.
- **Cover:** `next/image` in a 2:3 `AspectRatio`. If there's no image, show a fallback tile in `bg-muted` with the media-type icon.
- **Sections:** "Why it was recommended" (blockquote style), then "About" (markdown), then the recommender, then the review.
- **Review section states** (from `canSeeReview` / `canSeeRecommender` in the data model):

  | Viewer & state | Shows |
  |---|---|
  | Assignee, no review | `Button` "Write your review" |
  | Assignee, reviewed | Their review + "Edit review" + their now-revealed recommender |
  | Recommender, before reveal | "Reviews are revealed when the host reveals everyone" with lucide `Lock`, muted |
  | Anyone, after reveal | The review |
  | Anyone, after reveal, no review | "Not reviewed yet" |

### 6.4 Who can open a recommendation page

| Viewer | Before draw | After draw, before reveal | After reveal |
|---|---|---|---|
| The recommender (own rec) | ✅ | ✅ | ✅ |
| The assignee | n/a | ✅ | ✅ |
| Other participants | ❌ 404 | ❌ 404 | ✅ |
| Non-participants | ❌ 404 | ❌ 404 | ❌ 404 |

Before the reveal, the recommender's view of their own rec never shows who drew it.

Use `notFound()` rather than a "forbidden" page so the URL doesn't confirm that the rec exists.

---

## 7. Submit recommendation `/events/[eventId]/recommend`

- **Access:** accepted members while the event is `open`. Otherwise, redirect to the event page with a toast.
- **Layout:** centered `Card` (`max-w-2xl`).

| Field | Component |
|---|---|
| Media type * | `ToggleGroup` (single) with the 5 type icons + labels. On mobile it wraps or scrolls. |
| Search | `Popover` + `Command` combobox. The source follows the selected type: Movie/Show → TMDB ("Search movies…" / "Search shows…"), Game → IGDB ("Search games…"), Book → Open Library ("Search books…"). It's hidden for Other. Results show a thumbnail, title and year. Picking one fetches details and fills the fields below. |
| Title * | `Input` |
| Year, Creator | `Input`s, side by side on `sm` and up |
| Cover image URL | `Input` + live thumbnail preview |
| Link | `Input` (`type="url"`) |
| Description | `MarkdownEditor` |
| Why are you recommending this? | `Textarea`, with helper text: "Shown to whoever draws this. Don't give away who you are!" |

- **Search behavior:**
  - The search is debounced (about 300ms, minimum 2 characters) and calls `/api/media/search`, cancelling stale requests with an `AbortController`.
  - Picking a result calls `/api/media/details`.
  - While details load, the fields show a `Spinner`.
  - Autofilled fields stay editable, and the "Description" prefill is plain text.
  - A "Clear" link resets the autofill.
- **Manual entry:** always available. A "Can't find it? Enter details manually" link under the search skips it. If the API fails, show inline muted text: "Search unavailable, enter details manually."
- **API details:** source mapping, field mapping and endpoints are in `data-model.md` §9.
- **Buttons:** "Cancel" and "Submit rec" (or "Save changes"). If a rec exists, add a "Delete" button that opens an `AlertDialog`.
- **On success:** redirect to `?tab=overview` with a toast.

---

## 8. Write review `/events/[eventId]/review`

- **Access:** the assignee only, while the event is `drawn` or `completed`.
- **Layout:** centered `Card` (`max-w-2xl`).
- **Top:** a compact `MediaSummary` of the assigned rec (thumbnail, title, type).

| Field | Component |
|---|---|
| Rating * | `StarRatingInput` (§12), 0.5–5 in half steps, with the value shown as text ("4.5 / 5") |
| Review | `MarkdownEditor` |

- **Button:** "Post review" (or "Save changes").
- **First post:** a celebratory reveal `Dialog` opens: "Your recommender was… (◯) **Sam**!" with a gold accent. Closing it goes to the recommendation detail page. After an edit, show a toast instead.
- **No delete button.** Per the data model, reviews can be edited but not deleted.

---

## 9. Manage event `/events/[eventId]/manage` (host only)

- **Header:** breadcrumb + title + "View event" link.
- **Sections:** use `Tabs` synced to `?section=` (`details | participants | phase`). Stack the sections on mobile, or keep the tabs: they scroll horizontally.
- **The host is a participant too.** Nothing on this page reveals rec contents, who drew what, or reviews before the reveal. It shows only counts and ✓ marks.

### Details
The same form as Create (§5), pre-filled. Editable while `open` or `drawn`.

### Participants

1. **Invite link card:** read-only `Input` with `/join/[code]`, a "Copy" `Button` (toast "Copied!") and a "Regenerate" `Button` (`outline`, lucide `RefreshCw`). Only shown while `open`.
   - Regenerate opens an `AlertDialog`: "The current link will stop working. Anyone who hasn't joined yet will need the new link. Pending invites sent by search aren't affected."
   - Confirming calls `regenerateInviteCode`, swaps in the new link and shows a toast "New invite link created".
2. **Invite by search:**
   - **Component:** `Popover` + `Command` combobox, debounced, calling `searchUsers`.
   - **Results:** `Item`s with avatar, name and @username. Never show the full email. Users already invited or accepted are shown disabled.
   - **On select:** invite the user, show a toast, and add them to the table.
3. **Participants list:**
   - **Desktop:** shadcn `Table` with columns Member (avatar + name), Role, Invite status `Badge`, Rec submitted (✓ / –), Actions.
   - **Below `md`:** the table becomes a stack of `Item`s.
   - **Actions** (open phase only): a `DropdownMenu` with "Revoke invite" (pending) or "Remove from event" (accepted, confirmed with an `AlertDialog`). The host's own row has no actions.

### Phase

A `Card` per phase action. Disabled actions explain why with a `Tooltip` or inline muted text.

| Action | Available when | UI |
|---|---|---|
| **Draw names** | `open`, ≥3 accepted, all have recs | Shows a checklist first ("✓ 5 participants (min 3)", "✗ 1 rec missing: Sam"). The button is disabled until everything passes. Clicking it opens an `AlertDialog`; if invites are pending, the dialog lists them ("These people haven't responded and will be left out: …"). Confirming calls `drawNames` with `acknowledgedPendingIds`. If the server returns `needs_confirmation`, refresh the list in the dialog. |
| **Re-draw** | `drawn`, zero reviews | `outline` button + `AlertDialog`: "Everyone gets a new assignment." Once any review exists, it's disabled with the explanation "A review has been posted, so the draw is locked." |
| **Reveal all recommenders** | `drawn` or `completed`, not yet revealed | Button in `bg-gold` + `AlertDialog`: "Everyone will see who recommended what, and all reviews. This can't be undone." It also shows review progress ("4 of 6 reviewed"), so the host can wait if they want. |
| **Complete event** | `drawn` | `AlertDialog`: "Reviews can still be posted after completion." |
| **Delete event** | always | A "Danger zone" `Card` with a red border. The `AlertDialog` requires typing the event title to confirm. |

---

## 10. Join page `/join/[inviteCode]`

- **Layout:** a centered `Card` with the event title, host avatar and name, participant count, status badge, and description (truncated).
- **Signed out:** "Sign in to join" goes to `/sign-in` and returns here afterward.
- **Signed in, not a member, event `open`:** "Join event" → joins, then redirects to the event page.
- **Already a member:** redirect straight to the event.
- **Event no longer `open`:** `Empty` state: "This event has already drawn names."
- **Invalid code:** `notFound()`.

---

## 11. Profile `/u/[username]`

```
 ┌──────────────────────────────────────────────────────────┐
 │ (Avatar xl)  Ari Smith                                   │
 │              @ari                                        │
 │              Sci-fi nerd, cozy-game enjoyer.  [✎ Edit]   │  ← edit: own profile only
 └──────────────────────────────────────────────────────────┘

 ⓘ Showing recs and reviews from 2 events you've shared with Ari   ← other viewers only

 [ Recommended (3) ] [ Reviewed (2) ]          ← Tabs on mobile; two columns on lg

 Recommended                         Reviewed
 ┌──────────────────────────┐        ┌──────────────────────────┐
 │ [img] Dune: Part Two     │        │ [img] Outer Wilds        │
 │ 🎬 · Family Movie Swap   │        │ 🎮 · Game Night ★★★★★    │
 ├──────────────────────────┤        ├──────────────────────────┤
 │ …                        │        │ …                        │
 └──────────────────────────┘        └──────────────────────────┘
```

- **Profile header card:** `Avatar` (size xl), full name in `font-display`, @username in muted text, and the bio (plain text, line breaks kept).
- **Editing the bio:** on your own profile, an "Edit" button opens a `Dialog` with a `Textarea`, limited to 280 characters with a counter. Name and photo come from Google through Clerk, so they aren't editable here.
- **Lists:**
  - **`lg` and up:** two columns side by side, each a `Card` containing `Item`s.
  - **Smaller screens:** one shadcn `Tabs` switching between the two lists.
- **Item content:** thumbnail, title, type icon, event name, and the star score on Reviewed items.
- **Empty lists:**
  - **Own profile:** shadcn `Empty`, e.g. "No reviews yet".
  - **Someone else's profile, no shared events:** "You haven't been in a revealed event with Ari yet."

### Profile visibility

Another user's profile shows **only recs and reviews from events you were personally in together**, and only once those events are revealed. The header card (avatar, name, @username, bio) is visible to every signed-in user.

| List | Owner sees | Other signed-in users see |
|---|---|---|
| Recommended | All of their own recs, labeled "Your recommendations" | Recs from events where **both** the viewer and the profile owner are `accepted` participants **and** reveal-all has happened |
| Reviewed | All of their own reviews, labeled "Your reviews" | Reviews matching the same shared + revealed rule |

- **"Shared"** means both users have `participant_members.status = 'accepted'` in that event. Pending, declined or expired invites don't count.
- **The reveal requirement still applies** within shared events. Without it, the profile would leak who recommended what, and reviews, before the reveal.
- **Labeling:** on someone else's profile, an `Alert` (lucide `Users` icon) above the lists says "Showing recs and reviews from **N** events you've shared with Ari". The list headings read "Recommended in shared events" and "Reviewed in shared events". Every item shows its event name, so it's clear where it came from.
- **Filter on the server**, using the same visibility helpers as the event pages. Filtered items must never reach the client, not even as counts. The tab counts reflect only what the viewer can see.

**Clicking an item** opens the recommendation detail page. The shared + revealed rule guarantees the viewer can access it (§6.4), so every visible item is a link.

---

## 12. Custom components (no shadcn equivalent)

Build these in `src/components/` from shadcn primitives and the theme tokens:

| Component | Built from | Notes |
|---|---|---|
| `StarRating` (display) | lucide `Star` / `StarHalf` | Gold fill. Sizes `sm` / `md` / `lg`. `aria-label="4.5 out of 5 stars"`. |
| `StarRatingInput` | `role="radiogroup"` with 10 hidden radios over 5 stars | Click the left or right half of a star for half steps. Arrow keys change the rating by ±0.5. Visible focus ring (`ring`). Plugs into a shadcn `Field` and react-hook-form. |
| `MarkdownEditor` | `Tabs` (Write / Preview) + `Textarea` | Preview uses `MarkdownContent`. Helper text: "Markdown supported". |
| `MarkdownContent` | `react-markdown` + `remark-gfm`, wrapped in `prose dark:prose-invert` | Raw HTML is disabled (react-markdown's default), so it's safe for user content. |
| `MediaCover` | `next/image` + `AspectRatio` | Fallback tile with the type icon. Allow image hosts in `next.config` `remotePatterns`: `image.tmdb.org`, `images.igdb.com`, `covers.openlibrary.org`, `img.clerk.com`. |
| `MediaSummary` | `Item` | Thumbnail + title + type + year. Used in forms and cards. |
| `MediaTypeBadge` | `Badge` | Icon + label per type. |
| `EventStatusBadge` | `Badge` | Mapping from §2. |
| `EventCard`, `DrawCard`, `RevealCard` | `Card` | §4.2, §6.2 |
| `UserChip` | `Avatar` + name | Shows "Former member" for soft-deleted users. |
| `PhaseStepper` | `Badge`s / styled steps | Open → Drawn → Completed |
| `ModeToggle` | `DropdownMenu` + `next-themes` | The shadcn docs pattern. |

---

## 13. Responsive rules

| Breakpoint | Behavior |
|---|---|
| base (< 640px) | Single column everywhere. Icon-only "Create" button. Tabs scroll horizontally. Tables become stacks of `Item`s. Covers sit above content. Dialogs are full width. |
| `sm` ≥ 640px | Event grid: 2 columns. DrawCard image goes to the left. Year and Creator fields side by side. |
| `md` ≥ 768px | Participants `Table` appears. Footer becomes a single row. |
| `lg` ≥ 1024px | Event grid: 3 columns. Overview gets its sidebar. Rec detail gets its sticky cover column. Profile shows two list columns. |
| ≥ 1152px | Content stops growing (`max-w-6xl`). Extra width becomes side margin. |

- **Forms** (create, recommend, review) are capped at `max-w-2xl` at every size so lines stay readable.
- **Touch targets** are at least 40px. shadcn's default `Button` size works; use `size="lg"` for primary calls to action on mobile.

---

## 14. shadcn components to install

```bash
pnpm dlx shadcn@latest init
pnpm dlx shadcn@latest add button card badge tabs avatar dropdown-menu dialog alert-dialog \
  alert input textarea field toggle-group popover command calendar table item empty \
  skeleton sonner separator tooltip progress breadcrumb aspect-ratio spinner
```

Other dependencies:

```bash
pnpm add next-themes react-hook-form @hookform/resolvers zod react-markdown remark-gfm @clerk/themes
pnpm add -D @tailwindcss/typography
```

---

## 15. UI decisions log

| Question | Decision |
|---|---|
| Can recommenders see who drew their rec before the reveal? | No. It stays hidden until reveal-all. |
| Who can open a revealed rec page? | Only participants of that event. Non-participants get a 404. |
| What do profiles show other users? | Only recs and reviews from events both users were accepted participants in, and only once revealed. Clearly labeled as shared events (§11). |
| Do pending invitees appear in the participants list? | Yes, for everyone, labeled "Invited". |
| Can the host regenerate the invite code? | Yes, from the manage page while the event is `open` (§9). |
| Usernames are the email local part, which exposes Gmail addresses | Accepted. |
