import { type Metadata } from "next";

import { EventForm } from "~/components/events/EventForm";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { requirePageUser } from "~/server/auth/currentUser";

export const metadata: Metadata = { title: "Create event" };

export default async function NewEventPage() {
  await requirePageUser();

  return (
    <Card className="mx-auto max-w-2xl">
      <CardHeader>
        <CardTitle className="text-3xl">Create an event</CardTitle>
      </CardHeader>

      <CardContent>
        <EventForm />
      </CardContent>
    </Card>
  );
}
