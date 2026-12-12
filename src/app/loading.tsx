import { EventCard_Loading } from "~/components/loading/EventCard_Loading";

export default function Loading() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <EventCard_Loading />

      <EventCard_Loading />

      <EventCard_Loading />
    </div>
  );
}
