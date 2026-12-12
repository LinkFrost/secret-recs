import { type Metadata } from "next";
import { notFound } from "next/navigation";

import { EventForm } from "~/components/events/EventForm";
import { DangerZone } from "~/components/events/manage/DangerZone";
import { InviteLinkCard } from "~/components/events/manage/InviteLinkCard";
import { InviteUserCombobox } from "~/components/events/manage/InviteUserCombobox";
import { MemberList } from "~/components/events/manage/MemberList";
import { PhaseControls } from "~/components/events/manage/PhaseControls";
import { LinkTabs } from "~/components/layout/LinkTabs";
import { PageBreadcrumb } from "~/components/layout/PageBreadcrumb";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { env } from "~/env";
import { requirePageUser } from "~/server/auth/currentUser";
import { getManageData } from "~/server/events/queries";
import { isUuid } from "~/utils/routeUtils";

export const metadata: Metadata = { title: "Manage event" };

const sections = [
  { value: "details", label: "Details" },
  { value: "participants", label: "Participants" },
  { value: "phase", label: "Phase" },
];

export default async function ManageEventPage(
  props: PageProps<"/events/[eventId]/manage">,
) {
  const { eventId } = await props.params;
  const { section } = await props.searchParams;

  if (!isUuid(eventId)) notFound();

  const user = await requirePageUser();
  const data = await getManageData(eventId, user.id);

  if (!data) notFound();

  const { event, members, reviewCount } = data;

  const activeSection =
    typeof section === "string" &&
    sections.some(({ value }) => value === section)
      ? section
      : "details";

  const isOpen = event.status === "open";

  return (
    <div className="space-y-6">
      <PageBreadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: event.title, href: `/events/${eventId}` },
          { label: "Manage" },
        ]}
      />

      <h1 className="text-3xl font-semibold md:text-4xl">Manage event</h1>

      <LinkTabs
        value={activeSection}
        items={sections.map((item) => ({
          ...item,
          href: `/events/${eventId}/manage?section=${item.value}`,
        }))}
      />

      {activeSection === "details" && (
        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle>Details</CardTitle>
          </CardHeader>

          <CardContent>
            {event.status === "completed" ? (
              <p className="text-sm text-muted-foreground">
                Completed events can&apos;t be edited.
              </p>
            ) : (
              <EventForm
                eventId={eventId}
                defaultValues={{
                  title: event.title,
                  descriptionMd: event.descriptionMd ?? "",
                  submissionDeadline: event.submissionDeadline,
                  reviewDeadline: event.reviewDeadline,
                }}
              />
            )}
          </CardContent>
        </Card>
      )}

      {activeSection === "participants" && (
        <div className="space-y-6">
          {isOpen && (
            <>
              <InviteLinkCard
                eventId={eventId}
                baseUrl={env.NEXT_PUBLIC_APP_URL}
                inviteCode={event.inviteCode}
              />

              <InviteUserCombobox eventId={eventId} />
            </>
          )}

          <MemberList
            eventId={eventId}
            eventStatus={event.status}
            members={members}
          />
        </div>
      )}

      {activeSection === "phase" && (
        <div className="max-w-3xl space-y-6">
          <PhaseControls
            event={{
              id: event.id,
              status: event.status,
              recommendersRevealedAt: event.recommendersRevealedAt,
            }}
            members={members}
            reviewCount={reviewCount}
          />

          <DangerZone eventId={eventId} title={event.title} />
        </div>
      )}
    </div>
  );
}
