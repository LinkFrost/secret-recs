import Link from "next/link";

import { UserAvatar } from "~/components/users/UserAvatar";
import { cn } from "~/utils/tailwindUtils";
import { getDisplayName, type PublicUser } from "~/utils/userUtils";

type UserChipProps = {
  user: PublicUser;
  className?: string;
};

export const UserChip = ({ user, className }: UserChipProps) => {
  const content = (
    <>
      <UserAvatar user={user} className="size-6" />

      <span className="truncate font-medium">{getDisplayName(user)}</span>
    </>
  );

  const classes = cn("inline-flex min-w-0 items-center gap-2", className);

  if (user.deletedAt) return <span className={classes}>{content}</span>;

  return (
    <Link
      href={`/u/${user.username}`}
      className={cn(classes, "hover:text-primary")}
    >
      {content}
    </Link>
  );
};
