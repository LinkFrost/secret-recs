import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar";
import { getInitials, type PublicUser } from "~/utils/userUtils";

type UserAvatarProps = {
  user: PublicUser;
  className?: string;
};

export const UserAvatar = ({ user, className }: UserAvatarProps) => (
  <Avatar className={className}>
    {user.imageUrl && !user.deletedAt && (
      <AvatarImage src={user.imageUrl} alt="" />
    )}

    <AvatarFallback>{user.deletedAt ? "?" : getInitials(user)}</AvatarFallback>
  </Avatar>
);
