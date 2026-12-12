import "server-only";

import { z } from "zod";

import { env } from "~/env";
import { type MediaDetails, type MediaSearchResult } from "~/utils/mediaUtils";
import { fetchJson } from "./shared";

const SITE_URL = "https://openlibrary.org";
const COVER_URL = "https://covers.openlibrary.org/b/id";
const SEARCH_FIELDS = "key,title,author_name,first_publish_year,cover_i";

const searchSchema = z.object({
  docs: z.array(
    z.object({
      key: z.string(),
      title: z.string(),
      author_name: z.array(z.string()).nullish(),
      first_publish_year: z.number().nullish(),
      cover_i: z.number().nullish(),
    }),
  ),
});

const workSchema = z.object({
  description: z.union([z.string(), z.object({ value: z.string() })]).nullish(),
});

const init = (revalidate: number) => ({
  headers: {
    Accept: "application/json",
    "User-Agent": `SecretRecs/1.0 (${env.NEXT_PUBLIC_APP_URL})`,
  },
  next: { revalidate },
});

const toResult = (
  doc: z.infer<typeof searchSchema>["docs"][number],
): MediaSearchResult => ({
  externalSource: "open_library",
  externalId: doc.key.split("/").pop() ?? doc.key,
  title: doc.title,
  releaseYear: doc.first_publish_year ?? null,
  imageUrl: doc.cover_i ? `${COVER_URL}/${doc.cover_i}-L.jpg` : null,
});

export const searchOpenLibrary = async (term: string) => {
  const url = new URL(`${SITE_URL}/search.json`);

  url.searchParams.set("q", term);
  url.searchParams.set("fields", SEARCH_FIELDS);
  url.searchParams.set("limit", "10");

  const { docs } = await fetchJson(url, searchSchema, init(3600));

  return docs.map(toResult);
};

export const getOpenLibraryDetails = async (
  id: string,
): Promise<MediaDetails> => {
  if (!/^OL\d+W$/.test(id)) throw new Error("Invalid Open Library id.");

  const searchUrl = new URL(`${SITE_URL}/search.json`);

  searchUrl.searchParams.set("q", `key:/works/${id}`);
  searchUrl.searchParams.set("fields", SEARCH_FIELDS);
  searchUrl.searchParams.set("limit", "1");

  const [{ docs }, work] = await Promise.all([
    fetchJson(searchUrl, searchSchema, init(86400)),
    fetchJson(new URL(`${SITE_URL}/works/${id}.json`), workSchema, init(86400)),
  ]);

  const [doc] = docs;

  if (!doc) throw new Error("Book not found.");

  const description =
    typeof work.description === "string"
      ? work.description
      : work.description?.value;

  return {
    ...toResult(doc),
    creator: doc.author_name?.[0] ?? null,
    descriptionMd: description ?? null,
    url: `${SITE_URL}/works/${id}`,
  };
};
