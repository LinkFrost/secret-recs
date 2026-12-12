import { z } from "zod";

export const reviewSchema = z.object({
  score: z.number().int().min(1, "Pick a rating.").max(10),
  reviewMd: z
    .string()
    .trim()
    .max(10000, "Keep reviews under 10,000 characters."),
});

export type ReviewValues = z.infer<typeof reviewSchema>;

export const scoreToStars = (score: number) => score / 2;

export const formatStars = (score: number) => `${scoreToStars(score)} / 5`;
