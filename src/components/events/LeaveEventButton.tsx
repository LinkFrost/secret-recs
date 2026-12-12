"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "~/components/ui/alert-dialog";
import { Button } from "~/components/ui/button";
import { leaveEvent } from "~/server/members/actions";

export const LeaveEventButton = ({ eventId }: { eventId: string }) => {
  const router = useRouter();

  const [isPending, setIsPending] = useState(false);

  const handleLeave = async () => {
    setIsPending(true);

    const result = await leaveEvent(eventId);

    setIsPending(false);

    if (!result.ok) {
      toast.error(result.error);

      return;
    }

    toast.success("You left the event.");
    router.push("/");
  };

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" className="w-full text-destructive">
          Leave event
        </Button>
      </AlertDialogTrigger>

      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Leave this event?</AlertDialogTitle>

          <AlertDialogDescription>
            Your recommendation will be removed. You can rejoin with the invite
            link while the event is still open.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel>Stay</AlertDialogCancel>

          <AlertDialogAction disabled={isPending} onClick={handleLeave}>
            Leave
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
