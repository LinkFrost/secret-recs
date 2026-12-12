import Link from "next/link";

import { getCurrentUser } from "~/server/auth/currentUser";

export const Footer = async () => {
  const user = await getCurrentUser();

  return (
    <footer className="relative border-t py-6 text-sm text-muted-foreground festive:wrap-pattern">
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 hidden h-1.5 candy-stripe festive:block"
      />

      <div className="page-container space-y-4">
        <div className="flex flex-col items-center justify-between gap-2 text-center sm:flex-row sm:text-left">
          <p>Secret Recs · Made for the holidays 🎄</p>

          {!user && (
            <nav className="flex gap-4">
              <Link href="/#how-it-works" className="hover:text-foreground">
                How it works
              </Link>
            </nav>
          )}
        </div>

        <p className="text-center text-xs sm:text-left">
          This product uses the TMDB API but is not endorsed or certified by
          TMDB. Game data from IGDB. Book data from Open Library.
        </p>
      </div>
    </footer>
  );
};
