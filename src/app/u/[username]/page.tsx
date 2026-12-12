import { UsersIcon } from "lucide-react";
import { type Metadata } from "next";
import { notFound } from "next/navigation";

import { EditBioDialog } from "~/components/profile/EditBioDialog";
import { ProfileItemList } from "~/components/profile/ProfileItemList";
import { Alert, AlertDescription } from "~/components/ui/alert";
import { Card, CardContent } from "~/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { UserAvatar } from "~/components/users/UserAvatar";
import { requirePageUser } from "~/server/auth/currentUser";
import { getProfileLists, getUserByUsername } from "~/server/users/queries";
import { getDisplayName } from "~/utils/userUtils";

export async function generateMetadata(
  props: PageProps<"/u/[username]">,
): Promise<Metadata> {
  const { username } = await props.params;
  const profile = await getUserByUsername(decodeURIComponent(username));

  return { title: profile ? `@${profile.username}` : "Profile" };
}

export default async function ProfilePage(props: PageProps<"/u/[username]">) {
  const params = await props.params;
  const username = decodeURIComponent(params.username);

  const viewer = await requirePageUser();
  const profile = await getUserByUsername(username);

  if (!profile) notFound();

  const { isOwner, recommended, reviewed, sharedEventCount } =
    await getProfileLists(profile.id, viewer.id);

  const name = getDisplayName(profile);

  const recommendedHeading = isOwner
    ? "Your recommendations"
    : "Recommended in shared events";

  const reviewedHeading = isOwner
    ? "Your reviews"
    : "Reviewed in shared events";

  const emptyRecommended = isOwner
    ? "Recs you submit to events will show up here."
    : `You haven't been in a revealed event with ${name} yet.`;

  const emptyReviewed = isOwner
    ? "Reviews you post will show up here."
    : `You haven't been in a revealed event with ${name} yet.`;

  const recommendedList = (
    <ProfileItemList items={recommended} emptyMessage={emptyRecommended} />
  );

  const reviewedList = (
    <ProfileItemList items={reviewed} emptyMessage={emptyReviewed} />
  );

  return (
    <div className="space-y-8">
      <Card>
        <CardContent className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <UserAvatar user={profile} className="size-24 text-2xl" />

          <div className="flex-1 space-y-1">
            <h1 className="text-3xl font-semibold">{name}</h1>

            <p className="text-muted-foreground">@{profile.username}</p>

            {profile.bio ? (
              <p className="pt-2 whitespace-pre-line">{profile.bio}</p>
            ) : (
              isOwner && (
                <p className="pt-2 text-sm text-muted-foreground">
                  Add a bio to tell people what you&apos;re into.
                </p>
              )
            )}
          </div>

          {isOwner && <EditBioDialog bio={profile.bio} />}
        </CardContent>
      </Card>

      {!isOwner && (
        <Alert>
          <UsersIcon />

          <AlertDescription>
            Showing recs and reviews from {sharedEventCount}{" "}
            {sharedEventCount === 1 ? "event" : "events"} you&apos;ve shared
            with {name}.
          </AlertDescription>
        </Alert>
      )}

      <div className="hidden gap-8 lg:grid lg:grid-cols-2">
        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">{recommendedHeading}</h2>

          {recommendedList}
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">{reviewedHeading}</h2>

          {reviewedList}
        </section>
      </div>

      <Tabs defaultValue="recommended" className="lg:hidden">
        <TabsList className="w-full">
          <TabsTrigger value="recommended">
            Recommended ({recommended.length})
          </TabsTrigger>

          <TabsTrigger value="reviewed">
            Reviewed ({reviewed.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="recommended" className="space-y-4">
          <h2 className="text-xl font-semibold">{recommendedHeading}</h2>

          {recommendedList}
        </TabsContent>

        <TabsContent value="reviewed" className="space-y-4">
          <h2 className="text-xl font-semibold">{reviewedHeading}</h2>

          {reviewedList}
        </TabsContent>
      </Tabs>
    </div>
  );
}
