"use client";

import { useClerk } from "@clerk/nextjs";
import { useRouter } from "next/navigation";

import { Button } from "~/components/ui/button";

type SignInTriggerProps = Omit<
  React.ComponentProps<typeof Button>,
  "onClick"
> & {
  redirectUrl?: string;
};

// Sends people to the in-app sign-in page. The page (not a modal) is what
// lets Google return to our own domain, which matters on *.vercel.app where
// Clerk's hosted Account Portal subdomain can't exist.
export const SignInTrigger = ({
  redirectUrl = "/",
  ...props
}: SignInTriggerProps) => {
  const clerk = useClerk();
  const router = useRouter();

  const handleClick = () => {
    // Already signed in on Clerk's side: refresh to pick up the session the
    // server hasn't seen yet.
    if (clerk.session) {
      router.push(redirectUrl);
      router.refresh();

      return;
    }

    router.push(`/sign-in?redirect_url=${encodeURIComponent(redirectUrl)}`);
  };

  return <Button onClick={handleClick} {...props} />;
};
