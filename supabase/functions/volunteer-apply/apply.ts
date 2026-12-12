import type { SendEmail } from "../_shared/email.ts";
import { emailField, textField, UserError } from "../_shared/http.ts";

export interface Application {
  full_name: string;
  email: string;
  phone: string | null;
  reason: string;
  availability: string;
}

export interface ApplyDependencies {
  /** Applications from this sender in the last hour. */
  recentCount: (source: string) => Promise<number>;
  save: (application: Application, source: string) => Promise<void>;
  sendEmail: SendEmail;
  /** Who is told about new applications. Nobody until it is set. */
  notify: string | undefined;
}

// Generous, because people may sign up together on a church's Wi-Fi.
const HOURLY_LIMIT = 20;

export function createApply({ recentCount, save, sendEmail, notify }: ApplyDependencies) {
  return async (body: Record<string, unknown>, source: string) => {
    // Hidden from people, so only a bot fills it in. It gets no hint.
    if (body.website) return { received: true };

    const application: Application = {
      full_name: textField(body.full_name, "your name", 120),
      email: emailField(body.email),
      phone: body.phone ? textField(body.phone, "your phone number", 40) : null,
      reason: textField(body.reason, "why you want to volunteer", 2000),
      availability: textField(body.availability, "your availability", 500),
    };

    if ((await recentCount(source)) >= HOURLY_LIMIT) {
      throw new UserError("Too many applications from this network. Please try again later.", 429);
    }

    // Saved first: if the email fails, admins still see it in Manage.
    await save(application, source);
    if (notify) await sendEmail({ to: notify, replyTo: application.email, ...notification(application) });
    return { received: true };
  };
}

function notification({ full_name, email, phone, reason, availability }: Application) {
  return {
    // One line, whatever was typed.
    subject: `New volunteer application: ${full_name.replace(/\s+/g, " ")}`,
    text: [
      "Someone applied to volunteer in the Guardian's Embrace app.",
      `Name: ${full_name}\nEmail: ${email}\nPhone: ${phone ?? "not given"}`,
      `Why they want to volunteer:\n${reason}`,
      `Availability:\n${availability}`,
      "To approve or decline, open the app and go to Profile, then Manage.",
    ].join("\n\n"),
  };
}
