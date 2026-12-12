import { clerkMiddleware } from "@clerk/nextjs/server";

// Access is checked where data is read (pages call requirePageUser, route
// handlers and server actions check the user), as Clerk now recommends.
export default clerkMiddleware();

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    // Clerk's Frontend API proxy, used automatically for production keys on
    // *.vercel.app. Its URLs end in .js, which the first pattern skips.
    "/__clerk/(.*)",
  ],
};
