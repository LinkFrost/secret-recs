import Link from "next/link";

import { Button } from "~/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "~/components/ui/empty";

export default function NotFound() {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle className="font-display text-3xl">
          Page not found
        </EmptyTitle>

        <EmptyDescription>
          It may not exist, or you may not have access to it.
        </EmptyDescription>
      </EmptyHeader>

      <EmptyContent>
        <Button asChild>
          <Link href="/">Back to your events</Link>
        </Button>
      </EmptyContent>
    </Empty>
  );
}
