"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { UserAvatar } from "~/components/users/UserAvatar";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "~/components/ui/item";
import { Spinner } from "~/components/ui/spinner";
import { respondToInvite } from "~/server/members/actions";
import { getDisplayName, type PublicUser } from "~/utils/userUtils";

type PendingInvitesProps = {
  invites: {
    eventId: string;
    eventTitle: string;
    inviter: PublicUser | null;
  }[];
};

export const PendingInvites = ({ invites }: PendingInvitesProps) => {
  const router = useRouter();

  const [pendingId, setPendingId] = useState<string | null>(null);

  const handleRespond = async (eventId: string, accept: boolean) => {
    setPendingId(eventId);

    const result = await respondToInvite({ eventId, accept });

    setPendingId(null);

    if (!result.ok) {
      toast.error(result.error);

      return;
    }

    toast.success(accept ? "You're in!" : "Invite declined.");
    router.refresh();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Pending invites</CardTitle>
      </CardHeader>

      <CardContent className="space-y-2">
        {invites.map((invite) => (
          <Item key={invite.eventId} variant="outline">
            {invite.inviter && (
              <ItemMedia>
                <UserAvatar user={invite.inviter} />
              </ItemMedia>
            )}

            <ItemContent>
              <ItemTitle>{invite.eventTitle}</ItemTitle>

              <ItemDescription>
                {invite.inviter
                  ? `${getDisplayName(invite.inviter)} invited you`
                  : "You've been invited"}
              </ItemDescription>
            </ItemContent>

            <ItemActions>
              <Button
                variant="outline"
                size="sm"
                disabled={pendingId === invite.eventId}
                onClick={() => handleRespond(invite.eventId, false)}
              >
                Decline
              </Button>

              <Button
                size="sm"
                disabled={pendingId === invite.eventId}
                onClick={() => handleRespond(invite.eventId, true)}
              >
                {pendingId === invite.eventId && <Spinner />}
                Accept
              </Button>
            </ItemActions>
          </Item>
        ))}
      </CardContent>
    </Card>
  );
};
