import { z } from "zod";

import { type MediaSource, mediaTypes } from "~/utils/recommendationUtils";

export type MediaSearchResult = {
  externalSource: MediaSource;
  externalId: string;
  title: string;
  releaseYear: number | null;
  imageUrl: string | null;
};

export type MediaDetails = MediaSearchResult & {
  creator: string | null;
  descriptionMd: string | null;
  url: string | null;
};

export const mediaSearchParamsSchema = z.object({
  type: z.enum(mediaTypes),
  q: z.string().trim().min(2).max(100),
});

export const mediaDetailsParamsSchema = z.object({
  type: z.enum(mediaTypes),
  id: z.string().trim().min(1).max(100),
});
