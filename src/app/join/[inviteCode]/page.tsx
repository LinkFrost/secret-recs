import { type Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { EventStatusBadge } from "~/components/events/EventStatusBadge";
import { JoinEventButton } from "~/components/events/JoinEventButton";
import { SignInTrigger } from "~/components/layout/SignInTrigger";
import { MarkdownContent } from "~/components/markdown/MarkdownContent";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "~/components/ui/empty";
import { UserChip } from "~/components/users/UserChip";
import { getCurrentUser } from "~/server/auth/currentUser";
import { db } from "~/server/db";
import { getMembership } from "~/server/events/access";
import { getEventByInviteCode } from "~/server/events/queries";

export const metadata: Metadata = { title: "Join event" };

export default async function JoinPage(props: PageProps<"/join/[inviteCode]">) {
  const { inviteCode } = await props.params;

  const [user, event] = await Promise.all([
    getCurrentUser(),
    getEventByInviteCode(inviteCode),
  ]);

  if (!event) notFound();

  if (user) {
    const membership = await getMembership(db, event.id, user.id);

    if (membership?.status === "accepted") redirect(`/events/${event.id}`);
  }

  return (
    <Card className="mx-auto max-w-lg">
      <CardHeader className="space-y-3">
        <p className="text-sm text-muted-foreground">You&apos;re invited to</p>

        <CardTitle className="text-3xl">{event.title}</CardTitle>

        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <EventStatusBadge status={event.status} />

          <span>
            Hosted by <UserChip user={event.host} />
          </span>

          <span>
            · {event.memberCount}{" "}
            {event.memberCount === 1 ? "participant" : "participants"}
          </span>
        </div>
      </CardHeader>

      {event.descriptionMd && (
        <CardContent>
          <div className="max-h-48 overflow-hidden">
            <MarkdownContent>{event.descriptionMd}</MarkdownContent>
          </div>
        </CardContent>
      )}

      <CardFooter className="justify-center">
        {event.status !== "open" ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>This event has already drawn names</EmptyTitle>

              <EmptyDescription>
                New people can&apos;t join once the draw has happened.
              </EmptyDescription>
            </EmptyHeader>

            {user && (
              <EmptyContent>
                <Button asChild variant="ghost">
                  <Link href="/">Back to your events</Link>
                </Button>
              </EmptyContent>
            )}
          </Empty>
        ) : user ? (
          <JoinEventButton inviteCode={inviteCode} />
        ) : (
          <SignInTrigger size="lg" redirectUrl={`/join/${inviteCode}`}>
            Sign in to join
          </SignInTrigger>
        )}
      </CardFooter>
    </Card>
  );
}
