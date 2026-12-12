"use client";

import { ChevronsUpDownIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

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
import { UserAvatar } from "~/components/users/UserAvatar";
import { inviteUser, searchUsers } from "~/server/members/actions";
import { getDisplayName, type PublicUser } from "~/utils/userUtils";

const MIN_QUERY_LENGTH = 2;
const DEBOUNCE_MS = 300;

export const InviteUserCombobox = ({ eventId }: { eventId: string }) => {
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PublicUser[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const trimmed = query.trim();
  const isSearchable = trimmed.length >= MIN_QUERY_LENGTH;

  useEffect(() => {
    if (!isSearchable) return;

    let cancelled = false;

    const search = async () => {
      setIsSearching(true);

      const result = await searchUsers({ eventId, query: trimmed });

      if (cancelled) return;

      setIsSearching(false);

      if (result.ok) setResults(result.data);
    };

    const timeout = setTimeout(() => void search(), DEBOUNCE_MS);

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [eventId, isSearchable, trimmed]);

  const handleInvite = async (user: PublicUser) => {
    setOpen(false);
    setQuery("");
    setResults([]);

    const result = await inviteUser({ eventId, userId: user.id });

    if (!result.ok) {
      toast.error(result.error);

      return;
    }

    toast.success(`Invited ${getDisplayName(user)}.`);
    router.refresh();
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between font-normal sm:w-80"
        >
          <span className="text-muted-foreground">
            Invite by name or email…
          </span>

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
            placeholder="Search people…"
          />

          <CommandList>
            {!isSearchable && (
              <p className="p-4 text-center text-sm text-muted-foreground">
                Type at least {MIN_QUERY_LENGTH} characters.
              </p>
            )}

            {isSearchable && isSearching && (
              <div className="flex justify-center p-4">
                <Spinner />
              </div>
            )}

            {isSearchable && !isSearching && (
              <>
                <CommandEmpty>No one found.</CommandEmpty>

                <CommandGroup>
                  {results.map((user) => (
                    <CommandItem
                      key={user.id}
                      value={user.id}
                      onSelect={() => handleInvite(user)}
                      className="gap-3"
                    >
                      <UserAvatar user={user} />

                      <span className="flex min-w-0 flex-col">
                        <span className="truncate">{getDisplayName(user)}</span>

                        <span className="truncate text-xs text-muted-foreground">
                          @{user.username}
                        </span>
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
