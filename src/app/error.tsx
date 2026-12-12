"use client";

import { TriangleAlertIcon } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";

export default function Error({ reset }: { reset: () => void }) {
  return (
    <div className="mx-auto max-w-lg space-y-4">
      <Alert variant="destructive">
        <TriangleAlertIcon />

        <AlertTitle>Something went wrong</AlertTitle>

        <AlertDescription>
          We couldn&apos;t load this page. Try again in a moment.
        </AlertDescription>
      </Alert>

      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
