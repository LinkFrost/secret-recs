import "server-only";

import { env } from "~/env";

const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const layout = (heading: string, body: string, href: string, cta: string) => `
<div style="font-family: system-ui, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; color: #1f2d24;">
  <h1 style="font-size: 22px; margin: 0 0 16px;">${escapeHtml(heading)}</h1>
  <p style="font-size: 16px; line-height: 1.5; margin: 0 0 24px;">${escapeHtml(body)}</p>
  <a href="${escapeHtml(href)}" style="display: inline-block; background: #1f6b43; color: #ffffff; padding: 10px 18px; border-radius: 8px; text-decoration: none;">${escapeHtml(cta)}</a>
</div>`;

export const eventUrl = (eventId: string) =>
  `${env.NEXT_PUBLIC_APP_URL}/events/${eventId}`;

export const inviteEmail = ({
  eventTitle,
  inviterName,
}: {
  eventTitle: string;
  inviterName: string;
}) => {
  const href = env.NEXT_PUBLIC_APP_URL;
  const heading = `${inviterName} invited you to ${eventTitle}`;
  const body = "Open Secret Recs to accept or decline the invite.";

  return {
    subject: `You're invited to ${eventTitle} on Secret Recs`,
    text: `${heading}\n\n${body}\n${href}`,
    html: layout(heading, body, href, "View invite"),
  };
};

export const drawEmail = ({
  eventTitle,
  eventId,
}: {
  eventTitle: string;
  eventId: string;
}) => {
  const href = eventUrl(eventId);
  const heading = `Names have been drawn for ${eventTitle}`;
  const body =
    "Your assignment is ready. Open Secret Recs to see what you got.";

  return {
    subject: `Names drawn: ${eventTitle}`,
    text: `${heading}\n\n${body}\n${href}`,
    html: layout(heading, body, href, "See your assignment"),
  };
};
