import { GiftIcon, PlusIcon } from "lucide-react";
import Link from "next/link";

import { FestiveLights } from "~/components/festive/FestiveLights";
import { FestiveToggle } from "~/components/festive/FestiveToggle";
import { AccountMenu } from "~/components/layout/AccountMenu";
import { ModeToggle } from "~/components/layout/ModeToggle";
import { SignInTrigger } from "~/components/layout/SignInTrigger";
import { Button } from "~/components/ui/button";
import { env } from "~/env";
import { getCurrentUser } from "~/server/auth/currentUser";

export const Header = async () => {
  const user = await getCurrentUser();

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
      <div className="page-container flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2">
          <GiftIcon className="size-6 text-festive" />

          <span className="font-display text-xl font-semibold">
            Secret Recs
          </span>
        </Link>

        <div className="flex items-center gap-2">
          {user && (
            <>
              <Button asChild size="icon" className="sm:hidden">
                <Link href="/events/new">
                  <PlusIcon />

                  <span className="sr-only">Create event</span>
                </Link>
              </Button>

              <Button asChild className="hidden sm:inline-flex">
                <Link href="/events/new">
                  <PlusIcon />
                  Create event
                </Link>
              </Button>
            </>
          )}

          {env.NEXT_PUBLIC_FESTIVE === "on" && <FestiveToggle />}

          <ModeToggle />

          {user ? (
            <AccountMenu user={user} />
          ) : (
            <SignInTrigger variant="outline">Sign in</SignInTrigger>
          )}
        </div>
      </div>

      {env.NEXT_PUBLIC_FESTIVE === "on" && <FestiveLights />}
    </header>
  );
};
