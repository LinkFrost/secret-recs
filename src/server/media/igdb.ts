import "server-only";

import { z } from "zod";

import { env } from "~/env";
import { type MediaDetails, type MediaSearchResult } from "~/utils/mediaUtils";
import { MediaUnavailableError } from "./shared";

const API_URL = "https://api.igdb.com/v4/games";
const TOKEN_URL = "https://id.twitch.tv/oauth2/token";
const IMAGE_URL = "https://images.igdb.com/igdb/image/upload/t_cover_big";
const TOKEN_MARGIN_MS = 60_000;

const tokenSchema = z.object({
  access_token: z.string(),
  expires_in: z.number(),
});

const gameSchema = z.object({
  id: z.number(),
  name: z.string(),
  first_release_date: z.number().nullish(),
  cover: z.object({ image_id: z.string() }).nullish(),
  summary: z.string().nullish(),
  url: z.string().nullish(),
  involved_companies: z
    .array(
      z.object({
        developer: z.boolean().nullish(),
        company: z.object({ name: z.string() }).nullish(),
      }),
    )
    .nullish(),
});

let cachedToken: { value: string; expiresAt: number } | null = null;

const getToken = async () => {
  if (!env.IGDB_CLIENT_ID || !env.IGDB_CLIENT_SECRET) {
    throw new MediaUnavailableError();
  }

  if (cachedToken && cachedToken.expiresAt - TOKEN_MARGIN_MS > Date.now()) {
    return cachedToken.value;
  }

  const url = new URL(TOKEN_URL);

  url.searchParams.set("client_id", env.IGDB_CLIENT_ID);
  url.searchParams.set("client_secret", env.IGDB_CLIENT_SECRET);
  url.searchParams.set("grant_type", "client_credentials");

  const response = await fetch(url, { method: "POST", cache: "no-store" });

  if (!response.ok) throw new Error(`Twitch auth failed: ${response.status}`);

  const token = tokenSchema.parse(await response.json());

  cachedToken = {
    value: token.access_token,
    expiresAt: Date.now() + token.expires_in * 1000,
  };

  return cachedToken.value;
};

const query = async (body: string, retry = true): Promise<unknown> => {
  const response = await fetch(API_URL, {
    method: "POST",
    cache: "no-store",
    headers: {
      "Client-ID": env.IGDB_CLIENT_ID ?? "",
      Authorization: `Bearer ${await getToken()}`,
      Accept: "application/json",
    },
    body,
  });

  if (response.status === 401 && retry) {
    cachedToken = null;

    return query(body, false);
  }

  if (!response.ok) throw new Error(`IGDB request failed: ${response.status}`);

  return response.json();
};

const toResult = (game: z.infer<typeof gameSchema>): MediaSearchResult => ({
  externalSource: "igdb",
  externalId: String(game.id),
  title: game.name,
  releaseYear: game.first_release_date
    ? new Date(game.first_release_date * 1000).getUTCFullYear()
    : null,
  imageUrl: game.cover ? `${IMAGE_URL}/${game.cover.image_id}.jpg` : null,
});

export const searchIgdb = async (term: string) => {
  const safeTerm = term.replace(/["\\;]/g, " ").trim();

  const games = z
    .array(gameSchema)
    .parse(
      await query(
        `search "${safeTerm}"; fields name,first_release_date,cover.image_id; limit 10;`,
      ),
    );

  return games.map(toResult);
};

export const getIgdbDetails = async (id: string): Promise<MediaDetails> => {
  if (!/^\d+$/.test(id)) throw new Error("Invalid IGDB id.");

  const [game] = z
    .array(gameSchema)
    .parse(
      await query(
        `fields name,first_release_date,cover.image_id,summary,url,involved_companies.developer,involved_companies.company.name; where id = ${id};`,
      ),
    );

  if (!game) throw new Error("Game not found.");

  const developer = game.involved_companies?.find(
    ({ developer: isDeveloper }) => isDeveloper,
  )?.company?.name;

  return {
    ...toResult(game),
    creator: developer ?? null,
    descriptionMd: game.summary ?? null,
    url: game.url ?? null,
  };
};
