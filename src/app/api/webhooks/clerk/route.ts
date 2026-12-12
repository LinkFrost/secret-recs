import { verifyWebhook } from "@clerk/nextjs/webhooks";
import { type NextRequest } from "next/server";

import { env } from "~/env";
import { markUserDeleted, upsertUser } from "~/server/auth/syncUser";

export async function POST(request: NextRequest) {
  let event: Awaited<ReturnType<typeof verifyWebhook>>;

  try {
    event = await verifyWebhook(request, {
      signingSecret: env.CLERK_WEBHOOK_SIGNING_SECRET,
    });
  } catch (error) {
    console.error("Webhook verification failed", error);

    return new Response("Invalid webhook", { status: 400 });
  }

  try {
    if (event.type === "user.created" || event.type === "user.updated") {
      const { data } = event;

      const email = data.email_addresses.find(
        ({ id }) => id === data.primary_email_address_id,
      )?.email_address;

      if (!email) return new Response("No primary email", { status: 200 });

      await upsertUser({
        clerkId: data.id,
        email,
        firstName: data.first_name,
        lastName: data.last_name,
        imageUrl: data.image_url,
      });
    } else if (event.type === "user.deleted" && event.data.id) {
      await markUserDeleted(event.data.id);
    }

    return new Response("OK", { status: 200 });
  } catch (error) {
    console.error("Webhook handling failed", error);

    return new Response("Webhook handling failed", { status: 500 });
  }
}
