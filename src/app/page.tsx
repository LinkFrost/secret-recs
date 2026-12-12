import { GiftIcon, PlusIcon } from "lucide-react";
import Link from "next/link";

import { EventCard } from "~/components/events/EventCard";
import { PendingInvites } from "~/components/events/PendingInvites";
import { LandingHero } from "~/components/layout/LandingHero";
import { Button } from "~/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "~/components/ui/empty";
import { getCurrentUser } from "~/server/auth/currentUser";
import { listMyEvents, listPendingInvites } from "~/server/events/queries";

export default async function HomePage() {
  const user = await getCurrentUser();

  if (!user) return <LandingHero />;

  const [events, invites] = await Promise.all([
    listMyEvents(user.id),
    listPendingInvites(user.id),
  ]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-4xl font-semibold">Secret Recs</h1>

          <p className="text-muted-foreground">
            Secret Santa, but for recommendations.
          </p>
        </div>

        <Button asChild>
          <Link href="/events/new">
            <PlusIcon />
            Create event
          </Link>
        </Button>
      </div>

      {invites.length > 0 && <PendingInvites invites={invites} />}

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Your events</h2>

        {events.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <GiftIcon />
              </EmptyMedia>

              <EmptyTitle>The tree is bare</EmptyTitle>

              <EmptyDescription>
                Create an event, or open an invite link to join one.
              </EmptyDescription>
            </EmptyHeader>

            <EmptyContent>
              <Button asChild>
                <Link href="/events/new">Create an event</Link>
              </Button>
            </EmptyContent>
          </Empty>
        ) : (
          <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
