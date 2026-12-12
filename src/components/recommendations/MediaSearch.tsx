"use client";

import { ChevronsUpDownIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { MediaCover } from "~/components/recommendations/MediaCover";
import { Button } from "~/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "~/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover";
import { Spinner } from "~/components/ui/spinner";
import { type MediaDetails, type MediaSearchResult } from "~/utils/mediaUtils";
import { type MediaType } from "~/utils/recommendationUtils";

const searchLabels = {
  movie: "movies",
  show: "shows",
  game: "games",
  book: "books",
  other: "media",
} satisfies Record<MediaType, string>;

const MIN_QUERY_LENGTH = 2;
const DEBOUNCE_MS = 300;

type MediaSearchProps = {
  type: MediaType;
  onSelect: (details: MediaDetails) => void;
};

export const MediaSearch = ({ type, onSelect }: MediaSearchProps) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<MediaSearchResult[]>([]);
  const [status, setStatus] = useState<
    "idle" | "loading" | "ready" | "unavailable"
  >("idle");
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);

  const trimmed = query.trim();
  const isSearchable = trimmed.length >= MIN_QUERY_LENGTH;

  useEffect(() => {
    if (!isSearchable) return;

    const controller = new AbortController();

    const search = async () => {
      setStatus("loading");

      try {
        const params = new URLSearchParams({ type, q: trimmed });

        const response = await fetch(`/api/media/search?${params}`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          setResults([]);
          setStatus("unavailable");

          return;
        }

        const body = (await response.json()) as {
          results: MediaSearchResult[];
        };

        setResults(body.results);
        setStatus("ready");
      } catch {
        if (!controller.signal.aborted) setStatus("unavailable");
      }
    };

    const timeout = setTimeout(() => void search(), DEBOUNCE_MS);

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [isSearchable, trimmed, type]);

  const handleSelect = async (result: MediaSearchResult) => {
    setIsLoadingDetails(true);
    setOpen(false);

    try {
      const params = new URLSearchParams({ type, id: result.externalId });
      const response = await fetch(`/api/media/details?${params}`);

      if (!response.ok) throw new Error("Details request failed.");

      const body = (await response.json()) as { details: MediaDetails | null };

      if (!body.details) throw new Error("No details returned.");

      onSelect(body.details);
    } catch {
      toast.error("Couldn't load every detail. Fill in the rest manually.");

      onSelect({
        ...result,
        creator: null,
        descriptionMd: null,
        url: null,
      });
    } finally {
      setIsLoadingDetails(false);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between font-normal"
        >
          {isLoadingDetails ? (
            <span className="flex items-center gap-2">
              <Spinner />
              Loading details…
            </span>
          ) : (
            <span className="text-muted-foreground">
              Search {searchLabels[type]}…
            </span>
          )}

          <ChevronsUpDownIcon className="opacity-50" />
        </Button>
      </PopoverTrigger>

      <PopoverContent
        className="w-(--radix-popover-trigger-width) p-0"
        align="start"
      >
        <Command shouldFilter={false}>
          <CommandInput
            value={query}
            onValueChange={setQuery}
            placeholder={`Search ${searchLabels[type]}…`}
          />

          <CommandList>
            {!isSearchable && (
              <p className="p-4 text-center text-sm text-muted-foreground">
                Type at least {MIN_QUERY_LENGTH} characters.
              </p>
            )}

            {isSearchable && status === "loading" && (
              <div className="flex justify-center p-4">
                <Spinner />
              </div>
            )}

            {isSearchable && status === "unavailable" && (
              <p className="p-4 text-center text-sm text-muted-foreground">
                Search unavailable, enter details manually.
              </p>
            )}

            {isSearchable && status === "ready" && (
              <>
                <CommandEmpty>No results.</CommandEmpty>

                <CommandGroup>
                  {results.map((result) => (
                    <CommandItem
                      key={result.externalId}
                      value={result.externalId}
                      onSelect={() => handleSelect(result)}
                      className="gap-3"
                    >
                      <MediaCover
                        src={result.imageUrl}
                        title={result.title}
                        type={type}
                        className="w-8 shrink-0"
                      />

                      <span className="flex min-w-0 flex-col">
                        <span className="truncate">{result.title}</span>

                        {result.releaseYear && (
                          <span className="text-xs text-muted-foreground">
                            {result.releaseYear}
                          </span>
                        )}
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};
