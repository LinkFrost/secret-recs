import "server-only";

import { z } from "zod";

import { env } from "~/env";
import { type MediaDetails, type MediaSearchResult } from "~/utils/mediaUtils";
import {
  emptyToNull,
  fetchJson,
  MediaUnavailableError,
  parseYear,
} from "./shared";

const API_URL = "https://api.themoviedb.org/3";
const IMAGE_URL = "https://image.tmdb.org/t/p/w500";
const SITE_URL = "https://www.themoviedb.org";

type Kind = "movie" | "tv";

const searchSchema = z.object({
  results: z.array(
    z.object({
      id: z.number(),
      title: z.string().nullish(),
      name: z.string().nullish(),
      release_date: z.string().nullish(),
      first_air_date: z.string().nullish(),
      poster_path: z.string().nullish(),
    }),
  ),
});

const detailsSchema = z.object({
  id: z.number(),
  title: z.string().nullish(),
  name: z.string().nullish(),
  release_date: z.string().nullish(),
  first_air_date: z.string().nullish(),
  poster_path: z.string().nullish(),
  overview: z.string().nullish(),
  created_by: z.array(z.object({ name: z.string() })).nullish(),
  credits: z
    .object({
      crew: z.array(z.object({ job: z.string(), name: z.string() })),
    })
    .nullish(),
});

const request = (
  path: string,
  params: Record<string, string>,
  revalidate: number,
) => {
  if (!env.TMDB_API_READ_TOKEN) throw new MediaUnavailableError();

  const url = new URL(`${API_URL}${path}`);

  Object.entries(params).forEach(([key, value]) =>
    url.searchParams.set(key, value),
  );

  return {
    url,
    init: {
      headers: {
        Authorization: `Bearer ${env.TMDB_API_READ_TOKEN}`,
        Accept: "application/json",
      },
      next: { revalidate },
    },
  };
};

const toResult = (
  item: z.infer<typeof searchSchema>["results"][number],
): MediaSearchResult => ({
  externalSource: "tmdb",
  externalId: String(item.id),
  title: item.title ?? item.name ?? "Untitled",
  releaseYear: parseYear(item.release_date ?? item.first_air_date),
  imageUrl: item.poster_path ? `${IMAGE_URL}${item.poster_path}` : null,
});

export const searchTmdb = async (kind: Kind, query: string) => {
  const { url, init } = request(
    `/search/${kind}`,
    { query, include_adult: "false" },
    3600,
  );

  const { results } = await fetchJson(url, searchSchema, init);

  return results.slice(0, 10).map(toResult);
};

export const getTmdbDetails = async (
  kind: Kind,
  id: string,
): Promise<MediaDetails> => {
  const { url, init } = request(
    `/${kind}/${id}`,
    kind === "movie" ? { append_to_response: "credits" } : {},
    86400,
  );

  const item = await fetchJson(url, detailsSchema, init);

  const creator =
    kind === "movie"
      ? item.credits?.crew.find(({ job }) => job === "Director")?.name
      : item.created_by?.map(({ name }) => name).join(", ");

  return {
    ...toResult(item),
    creator: emptyToNull(creator),
    descriptionMd: emptyToNull(item.overview),
    url: `${SITE_URL}/${kind}/${item.id}`,
  };
};
