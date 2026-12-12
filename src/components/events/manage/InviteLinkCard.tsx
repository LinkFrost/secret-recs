"use client";

import { CopyIcon, RefreshCwIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "~/components/events/manage/ConfirmDialog";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { regenerateInviteCode } from "~/server/events/actions";

type InviteLinkCardProps = {
  eventId: string;
  baseUrl: string;
  inviteCode: string;
};

export const InviteLinkCard = ({
  eventId,
  baseUrl,
  inviteCode,
}: InviteLinkCardProps) => {
  const [code, setCode] = useState(inviteCode);

  const link = `${baseUrl}/join/${code}`;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(link);

    toast.success("Copied!");
  };

  const handleRegenerate = async () => {
    const result = await regenerateInviteCode(eventId);

    if (!result.ok) {
      toast.error(result.error);

      return;
    }

    setCode(result.data.inviteCode);
    toast.success("New invite link created.");
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Invite link</CardTitle>
      </CardHeader>

      <CardContent className="space-y-3">
        <div className="flex gap-2">
          <Input readOnly value={link} aria-label="Invite link" />

          <Button type="button" variant="outline" onClick={handleCopy}>
            <CopyIcon />
            Copy
          </Button>

          <ConfirmDialog
            trigger={
              <Button type="button" variant="outline">
                <RefreshCwIcon />
                Regenerate
              </Button>
            }
            title="Regenerate invite link?"
            description="The current link will stop working. Anyone who hasn't joined yet will need the new link. Pending invites sent by search aren't affected."
            confirmLabel="Regenerate"
            onConfirm={handleRegenerate}
          />
        </div>

        <p className="text-sm text-muted-foreground">
          Anyone with this link can join while the event is open.
        </p>
      </CardContent>
    </Card>
  );
};
