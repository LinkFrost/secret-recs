import { clerkMiddleware } from "@clerk/nextjs/server";

// Access is checked where data is read (pages call requirePageUser, route
// handlers and server actions check the user), as Clerk now recommends.
export default clerkMiddleware();

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
