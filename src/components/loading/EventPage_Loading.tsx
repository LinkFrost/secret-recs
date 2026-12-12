import { Card, CardContent, CardHeader } from "~/components/ui/card";
import { Skeleton } from "~/components/ui/skeleton";

export const EventPage_Loading = () => (
  <div className="space-y-6">
    <Skeleton className="h-5 w-48" />

    <Skeleton className="h-10 w-2/3" />

    <Skeleton className="h-9 w-72" />

    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader>
          <Skeleton className="h-6 w-40" />
        </CardHeader>

        <CardContent className="space-y-2">
          <Skeleton className="h-4 w-full" />

          <Skeleton className="h-4 w-5/6" />

          <Skeleton className="h-4 w-2/3" />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-24" />
        </CardHeader>

        <CardContent>
          <Skeleton className="h-8 w-full" />
        </CardContent>
      </Card>
    </div>
  </div>
);
