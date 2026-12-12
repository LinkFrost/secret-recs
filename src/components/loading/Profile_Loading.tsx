import { Card, CardContent } from "~/components/ui/card";
import { Skeleton } from "~/components/ui/skeleton";

export const Profile_Loading = () => (
  <div className="space-y-8">
    <Card>
      <CardContent className="flex items-center gap-6">
        <Skeleton className="size-24 rounded-full" />

        <div className="space-y-2">
          <Skeleton className="h-8 w-48" />

          <Skeleton className="h-4 w-24" />
        </div>
      </CardContent>
    </Card>

    <div className="grid gap-8 lg:grid-cols-2">
      <Skeleton className="h-48 w-full" />

      <Skeleton className="h-48 w-full" />
    </div>
  </div>
);
