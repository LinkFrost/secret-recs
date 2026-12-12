import { recommendations } from "~/server/db/schema";

// Everything about a rec except who recommended it.
export const recommendationFields = {
  id: recommendations.id,
  eventId: recommendations.eventId,
  title: recommendations.title,
  type: recommendations.type,
  descriptionMd: recommendations.descriptionMd,
  recommendationReason: recommendations.recommendationReason,
  externalSource: recommendations.externalSource,
  imageUrl: recommendations.imageUrl,
  releaseYear: recommendations.releaseYear,
  creator: recommendations.creator,
  url: recommendations.url,
};
