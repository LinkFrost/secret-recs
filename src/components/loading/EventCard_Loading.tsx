import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "~/components/ui/card";
import { Skeleton } from "~/components/ui/skeleton";

export const EventCard_Loading = () => (
  <Card>
    <CardHeader className="space-y-2">
      <Skeleton className="h-6 w-3/4" />

      <Skeleton className="h-5 w-24" />
    </CardHeader>

    <CardContent>
      <Skeleton className="h-4 w-1/2" />
    </CardContent>

    <CardFooter>
      <Skeleton className="size-7 rounded-full" />
    </CardFooter>
  </Card>
);
