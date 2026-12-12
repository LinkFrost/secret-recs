"use client";

import { CheckIcon, CrownIcon, MoreHorizontalIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "~/components/events/manage/ConfirmDialog";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { UserAvatar } from "~/components/users/UserAvatar";
import { removeMember } from "~/server/members/actions";
import { type EventStatus } from "~/utils/eventUtils";
import { getDisplayName, type PublicUser } from "~/utils/userUtils";

type Member = {
  memberId: string;
  role: "host" | "member";
  status: "invited" | "accepted" | "declined" | "expired";
  hasSubmitted: boolean;
  user: PublicUser;
};

type MemberListProps = {
  eventId: string;
  eventStatus: EventStatus;
  members: Member[];
};

const statusLabels = {
  invited: "Invited",
  accepted: "Accepted",
  declined: "Declined",
  expired: "Expired",
};

const MemberActions = ({
  eventId,
  member,
}: {
  eventId: string;
  member: Member;
}) => {
  const router = useRouter();

  const [open, setOpen] = useState(false);

  const isAccepted = member.status === "accepted";

  const handleRemove = async () => {
    const result = await removeMember({ eventId, memberId: member.memberId });

    if (!result.ok) {
      toast.error(result.error);

      return;
    }

    toast.success(isAccepted ? "Member removed." : "Invite revoked.");
    router.refresh();
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon">
            <MoreHorizontalIcon />

            <span className="sr-only">
              Actions for {getDisplayName(member.user)}
            </span>
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setOpen(true)}>
            {isAccepted ? "Remove from event" : "Revoke invite"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={isAccepted ? "Remove this member?" : "Revoke this invite?"}
        description={
          isAccepted
            ? `${getDisplayName(member.user)} and their rec will be removed from the event.`
            : `${getDisplayName(member.user)} will no longer be invited.`
        }
        confirmLabel={isAccepted ? "Remove" : "Revoke"}
        onConfirm={handleRemove}
      />
    </>
  );
};

export const MemberList = ({
  eventId,
  eventStatus,
  members,
}: MemberListProps) => {
  const canManage = eventStatus === "open";

  const renderActions = (member: Member) =>
    canManage && member.role !== "host" ? (
      <MemberActions eventId={eventId} member={member} />
    ) : null;

  return (
    <>
      <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Member</TableHead>

              <TableHead>Role</TableHead>

              <TableHead>Invite</TableHead>

              <TableHead>Rec submitted</TableHead>

              <TableHead className="w-12">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {members.map((member) => (
              <TableRow key={member.memberId}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <UserAvatar user={member.user} />

                    <div className="flex flex-col">
                      <span>{getDisplayName(member.user)}</span>

                      <span className="text-xs text-muted-foreground">
                        @{member.user.username}
                      </span>
                    </div>
                  </div>
                </TableCell>

                <TableCell>
                  {member.role === "host" ? (
                    <Badge variant="outline">
                      <CrownIcon />
                      Host
                    </Badge>
                  ) : (
                    "Member"
                  )}
                </TableCell>

                <TableCell>
                  <Badge
                    variant={
                      member.status === "accepted" ? "secondary" : "outline"
                    }
                  >
                    {statusLabels[member.status]}
                  </Badge>
                </TableCell>

                <TableCell>
                  {member.hasSubmitted ? (
                    <>
                      <CheckIcon className="size-4 text-primary" />

                      <span className="sr-only">Yes</span>
                    </>
                  ) : (
                    <span className="text-muted-foreground">–</span>
                  )}
                </TableCell>

                <TableCell>{renderActions(member)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ul className="space-y-2 md:hidden">
        {members.map((member) => (
          <li
            key={member.memberId}
            className="flex items-center gap-3 rounded-md border p-3"
          >
            <UserAvatar user={member.user} />

            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate">{getDisplayName(member.user)}</span>

              <span className="flex flex-wrap items-center gap-1.5 pt-1">
                {member.role === "host" && (
                  <Badge variant="outline">
                    <CrownIcon />
                    Host
                  </Badge>
                )}

                <Badge
                  variant={
                    member.status === "accepted" ? "secondary" : "outline"
                  }
                >
                  {statusLabels[member.status]}
                </Badge>

                {member.hasSubmitted && (
                  <Badge variant="outline">
                    <CheckIcon />
                    Rec in
                  </Badge>
                )}
              </span>
            </div>

            {renderActions(member)}
          </li>
        ))}
      </ul>
    </>
  );
};
