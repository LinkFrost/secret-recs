"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "~/components/ui/button";
import { Spinner } from "~/components/ui/spinner";
import { joinByCode } from "~/server/members/actions";

export const JoinEventButton = ({ inviteCode }: { inviteCode: string }) => {
  const router = useRouter();

  const [isPending, setIsPending] = useState(false);

  const handleJoin = async () => {
    setIsPending(true);

    const result = await joinByCode({ inviteCode });

    if (!result.ok) {
      setIsPending(false);
      toast.error(result.error);

      return;
    }

    router.push(`/events/${result.data.eventId}`);
  };

  return (
    <Button size="lg" disabled={isPending} onClick={handleJoin}>
      {isPending && <Spinner />}
      Join event
    </Button>
  );
};
