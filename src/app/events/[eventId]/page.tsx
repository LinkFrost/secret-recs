import { SettingsIcon } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { EventOverview } from "~/components/events/EventOverview";
import { EventStatusBadge } from "~/components/events/EventStatusBadge";
import { LinkTabs } from "~/components/layout/LinkTabs";
import { PageBreadcrumb } from "~/components/layout/PageBreadcrumb";
import { RevealTab } from "~/components/recommendations/RevealTab";
import { YourDrawTab } from "~/components/recommendations/YourDrawTab";
import { Button } from "~/components/ui/button";
import { UserChip } from "~/components/users/UserChip";
import { getCurrentUser, requirePageUser } from "~/server/auth/currentUser";
import { getEventPageData } from "~/server/events/queries";
import { isUuid } from "~/utils/routeUtils";

export async function generateMetadata(
  props: PageProps<"/events/[eventId]">,
): Promise<Metadata> {
  const { eventId } = await props.params;
  const user = await getCurrentUser();

  if (!user || !isUuid(eventId)) return { title: "Event" };

  const data = await getEventPageData(eventId, user.id);

  return { title: data?.event.title ?? "Event" };
}

export default async function EventPage(props: PageProps<"/events/[eventId]">) {
  const { eventId } = await props.params;
  const { tab } = await props.searchParams;

  if (!isUuid(eventId)) notFound();

  const user = await requirePageUser();
  const data = await getEventPageData(eventId, user.id);

  if (!data) notFound();

  const { event, isHost, progress } = data;

  const isRevealed = event.recommendersRevealedAt !== null;

  const requestedTab = typeof tab === "string" ? tab : "overview";

  const activeTab =
    requestedTab === "draw" || (requestedTab === "reveal" && isRevealed)
      ? requestedTab
      : "overview";

  const tabs = [
    { value: "overview", label: "Overview" },
    { value: "draw", label: "Your Draw" },
    ...(isRevealed ? [{ value: "reveal", label: "Reveal" }] : []),
  ].map((item) => ({
    ...item,
    href: `/events/${eventId}?tab=${item.value}`,
  }));

  return (
    <div className="space-y-6">
      <PageBreadcrumb
        items={[{ label: "Home", href: "/" }, { label: event.title }]}
      />

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-semibold md:text-4xl">
              {event.title}
            </h1>

            <EventStatusBadge status={event.status} revealed={isRevealed} />
          </div>

          <p className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
            Hosted by <UserChip user={event.host} /> · {progress.accepted}{" "}
            {progress.accepted === 1 ? "participant" : "participants"}
          </p>
        </div>

        {isHost && (
          <Button asChild variant="outline">
            <Link href={`/events/${eventId}/manage`}>
              <SettingsIcon />
              Manage
            </Link>
          </Button>
        )}
      </div>

      <LinkTabs value={activeTab} items={tabs} />

      {activeTab === "overview" && <EventOverview data={data} />}

      {activeTab === "draw" && (
        <YourDrawTab
          event={event}
          viewerId={user.id}
          missingRecs={progress.accepted - progress.submitted}
        />
      )}

      {activeTab === "reveal" && <RevealTab event={event} />}
    </div>
  );
}
