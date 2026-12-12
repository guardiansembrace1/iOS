/** Sends email through Resend (https://resend.com). Plain text only. */

export interface Email {
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
}

/** Resolves to false, and logs why, when the email could not be sent. */
export type SendEmail = (email: Email) => Promise<boolean>;

export const sendEmail: SendEmail = async ({ to, subject, text, replyTo }) => {
  const apiKey = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("EMAIL_FROM");
  if (!apiKey || !from) {
    console.warn("Email is not set up: RESEND_API_KEY or EMAIL_FROM is missing.");
    return false;
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject, text, reply_to: replyTo }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) console.error(`Resend answered ${response.status}`);
    return response.ok;
  } catch (error) {
    console.error("Could not reach Resend:", error);
    return false;
  }
};
