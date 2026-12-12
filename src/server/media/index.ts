import "server-only";

import { type MediaDetails, type MediaSearchResult } from "~/utils/mediaUtils";
import { type MediaType } from "~/utils/recommendationUtils";
import { getIgdbDetails, searchIgdb } from "./igdb";
import { getOpenLibraryDetails, searchOpenLibrary } from "./openLibrary";
import { getTmdbDetails, searchTmdb } from "./tmdb";

export const searchMedia = async (
  type: MediaType,
  query: string,
): Promise<MediaSearchResult[]> => {
  switch (type) {
    case "movie":
      return searchTmdb("movie", query);
    case "show":
      return searchTmdb("tv", query);
    case "game":
      return searchIgdb(query);
    case "book":
      return searchOpenLibrary(query);
    default:
      return [];
  }
};

export const getMediaDetails = async (
  type: MediaType,
  id: string,
): Promise<MediaDetails | null> => {
  switch (type) {
    case "movie":
      return getTmdbDetails("movie", id);
    case "show":
      return getTmdbDetails("tv", id);
    case "game":
      return getIgdbDetails(id);
    case "book":
      return getOpenLibraryDetails(id);
    default:
      return null;
  }
};
