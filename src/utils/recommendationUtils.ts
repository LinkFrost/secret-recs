import { z } from "zod";

export const mediaTypes = ["movie", "show", "game", "book", "other"] as const;

export const mediaSources = ["tmdb", "igdb", "open_library"] as const;

export type MediaType = (typeof mediaTypes)[number];

export type MediaSource = (typeof mediaSources)[number];

export const mediaTypeLabels = {
  movie: "Movie",
  show: "Show",
  game: "Game",
  book: "Book",
  other: "Other",
} satisfies Record<MediaType, string>;

export const mediaSourceLabels = {
  tmdb: "TMDB",
  igdb: "IGDB",
  open_library: "Open Library",
} satisfies Record<MediaSource, string>;

export const sourceForType = {
  movie: "tmdb",
  show: "tmdb",
  game: "igdb",
  book: "open_library",
  other: null,
} satisfies Record<MediaType, MediaSource | null>;

const optionalHttpUrl = z.union([
  z.literal(""),
  z.url({ protocol: /^https?$/, error: "Enter a valid http(s) link." }),
]);

export const recommendationSchema = z.object({
  type: z.enum(mediaTypes),
  title: z
    .string()
    .trim()
    .min(1, "Add a title.")
    .max(200, "Keep the title under 200 characters."),
  releaseYear: z.union([
    z.literal(""),
    z
      .string()
      .trim()
      .regex(/^\d{4}$/, "Enter a 4-digit year."),
  ]),
  creator: z.string().trim().max(200),
  imageUrl: optionalHttpUrl,
  url: optionalHttpUrl,
  descriptionMd: z.string().trim().max(10000),
  recommendationReason: z.string().trim().max(2000),
  externalSource: z.enum(mediaSources).nullable(),
  externalId: z.string().max(100).nullable(),
});

export type RecommendationValues = z.infer<typeof recommendationSchema>;

export const recommendationParamsSchema = z.object({
  eventId: z.uuid(),
  recommendationId: z.uuid(),
});

const optimizedImageHosts = new Set([
  "image.tmdb.org",
  "images.igdb.com",
  "covers.openlibrary.org",
  "img.clerk.com",
]);

export const isOptimizedImageHost = (src: string) => {
  try {
    return optimizedImageHosts.has(new URL(src).hostname);
  } catch {
    return false;
  }
};
