"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "~/components/events/manage/ConfirmDialog";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { deleteEvent } from "~/server/events/actions";

type DangerZoneProps = {
  eventId: string;
  title: string;
};

export const DangerZone = ({ eventId, title }: DangerZoneProps) => {
  const router = useRouter();

  const [confirmTitle, setConfirmTitle] = useState("");

  const handleDelete = async () => {
    const result = await deleteEvent({ eventId, confirmTitle });

    if (!result.ok) {
      toast.error(result.error);

      return;
    }

    toast.success("Event deleted.");
    router.push("/");
  };

  return (
    <Card className="border-destructive/50">
      <CardHeader>
        <CardTitle className="text-destructive">Danger zone</CardTitle>
      </CardHeader>

      <CardContent className="flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-md text-sm text-muted-foreground">
          Deleting the event removes every rec, assignment and review. This
          can&apos;t be undone.
        </p>

        <ConfirmDialog
          trigger={<Button variant="destructive">Delete event</Button>}
          title="Delete this event?"
          description="Type the event title to confirm."
          confirmLabel="Delete event"
          confirmDisabled={confirmTitle.trim() !== title}
          onConfirm={handleDelete}
        >
          <div className="space-y-2">
            <Label htmlFor="confirmTitle">Event title</Label>

            <Input
              id="confirmTitle"
              value={confirmTitle}
              onChange={(event) => setConfirmTitle(event.target.value)}
              placeholder={title}
            />
          </div>
        </ConfirmDialog>
      </CardContent>
    </Card>
  );
};
