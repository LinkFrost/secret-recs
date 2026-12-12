"use client";

import { useClerk } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "~/components/ui/button";

type SignInTriggerProps = Omit<
  React.ComponentProps<typeof Button>,
  "onClick"
> & {
  redirectUrl?: string;
};

// Opens Clerk's sign-in modal, and says something when it can't instead of
// silently doing nothing.
export const SignInTrigger = ({
  redirectUrl,
  ...props
}: SignInTriggerProps) => {
  const clerk = useClerk();
  const router = useRouter();

  const handleClick = () => {
    if (!clerk.loaded) {
      toast.info("Sign-in is still loading. Try again in a moment.");

      return;
    }

    // Clerk won't open the modal for someone who is already signed in, so
    // refresh to pick up the session the server hasn't seen yet.
    if (clerk.session) {
      router.push(redirectUrl ?? "/");
      router.refresh();

      return;
    }

    void clerk.openSignIn({ forceRedirectUrl: redirectUrl });
  };

  return <Button onClick={handleClick} {...props} />;
};
