import "server-only";

import nodemailer, { type Transporter } from "nodemailer";

import { env } from "~/env";

let transporter: Transporter | null | undefined;

const getTransporter = () => {
  if (transporter !== undefined) return transporter;

  const port = env.SMTP_PORT ?? 587;

  transporter = env.SMTP_HOST
    ? nodemailer.createTransport({
        host: env.SMTP_HOST,
        port,
        secure: port === 465,
        auth: env.SMTP_USER
          ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD }
          : undefined,
      })
    : null;

  return transporter;
};

type Email = { to: string; subject: string; text: string; html: string };

export const sendEmail = async ({ to, subject, text, html }: Email) => {
  const client = getTransporter();

  if (!client) {
    console.warn("SMTP is not configured, skipping email:", subject);

    return;
  }

  try {
    await client.sendMail({
      from: env.EMAIL_FROM ?? env.SMTP_USER,
      to,
      subject,
      text,
      html,
    });
  } catch (error) {
    console.error("Failed to send email", error);
  }
};
