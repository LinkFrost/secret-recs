import "server-only";

import { type z } from "zod";

export class MediaUnavailableError extends Error {}

export const emptyToNull = (value: string | null | undefined) =>
  value === undefined || value === null || value === "" ? null : value;

export const parseYear = (date: string | null | undefined) => {
  const year = Number(date?.slice(0, 4));

  return Number.isInteger(year) && year > 0 ? year : null;
};

export const fetchJson = async <S extends z.ZodType>(
  url: URL,
  schema: S,
  init: RequestInit,
) => {
  const response = await fetch(url, init);

  if (!response.ok) {
    throw new Error(`Request to ${url.hostname} failed: ${response.status}`);
  }

  return schema.parse(await response.json());
};
