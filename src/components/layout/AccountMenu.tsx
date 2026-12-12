"use client";

import { useClerk } from "@clerk/nextjs";
import { LayoutGridIcon, LogOutIcon, UserIcon } from "lucide-react";
import Link from "next/link";

import { UserAvatar } from "~/components/users/UserAvatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { getDisplayName, type PublicUser } from "~/utils/userUtils";

export const AccountMenu = ({ user }: { user: PublicUser }) => {
  const { signOut } = useClerk();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
        <UserAvatar user={user} className="size-9" />

        <span className="sr-only">Open account menu</span>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="flex flex-col">
          <span className="truncate">{getDisplayName(user)}</span>

          <span className="truncate text-xs font-normal text-muted-foreground">
            @{user.username}
          </span>
        </DropdownMenuLabel>

        <DropdownMenuSeparator />

        <DropdownMenuItem asChild>
          <Link href={`/u/${user.username}`}>
            <UserIcon />
            Profile
          </Link>
        </DropdownMenuItem>

        <DropdownMenuItem asChild>
          <Link href="/">
            <LayoutGridIcon />
            My events
          </Link>
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem onClick={() => signOut({ redirectUrl: "/" })}>
          <LogOutIcon />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
